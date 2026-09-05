// OpenCV.js Browser-based WebAssembly integration & image preprocessing pipeline
import { OpenCvConfig } from './types'

declare global {
  interface Window {
    cv: any
    Module: any
    cvLoadedPromise?: Promise<boolean>
  }
}

let isOpenCvReady = false
let openCvLoadPromise: Promise<boolean> | null = null

// Asynchronously load OpenCV.js WebAssembly from fast CDN (non-blocking)
export function loadOpenCv(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (isOpenCvReady && window.cv && window.cv.Mat) return Promise.resolve(true)
  if (openCvLoadPromise) return openCvLoadPromise

  openCvLoadPromise = new Promise((resolve) => {
    if (window.cv && window.cv.Mat) {
      isOpenCvReady = true
      return resolve(true)
    }

    // Prepare Module before script tag loads
    if (!window.Module) {
      window.Module = {
        onRuntimeInitialized: () => {
          isOpenCvReady = true
          console.info('OpenCV.js WASM runtime initialized successfully.')
          resolve(true)
        }
      }
    }

    // Set a fast safety timeout (1500ms): if network is slow, resolve immediately so UI never blocks!
    const safetyTimeout = setTimeout(() => {
      console.info('OpenCV.js loading in background; operating in fast Canvas contrast mode until ready.')
      resolve(isOpenCvAvailable())
    }, 1500)

    const existingScript = document.getElementById('opencv-wasm-script')
    if (!existingScript) {
      const script = document.createElement('script')
      script.id = 'opencv-wasm-script'
      // Fast globally cached CDN
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/opencv.js/4.8.0/opencv.min.js'
      script.async = true
      script.defer = true

      script.onload = () => {
        clearTimeout(safetyTimeout)
        if (window.cv && window.cv.Mat) {
          isOpenCvReady = true
          resolve(true)
        } else {
          // Poll briefly for Mat
          const interval = setInterval(() => {
            if (window.cv && window.cv.Mat) {
              clearInterval(interval)
              isOpenCvReady = true
              resolve(true)
            }
          }, 50)
          setTimeout(() => {
            clearInterval(interval)
            resolve(isOpenCvAvailable())
          }, 3000)
        }
      }

      script.onerror = () => {
        clearTimeout(safetyTimeout)
        console.warn('OpenCV.js script load error. Using high-performance Canvas contrast pipeline.')
        resolve(false)
      }

      document.body.appendChild(script)
    } else {
      clearTimeout(safetyTimeout)
      resolve(isOpenCvAvailable())
    }

    // Secondary background watcher to flip isOpenCvReady whenever cv becomes available
    const bgWatcher = setInterval(() => {
      if (window.cv && window.cv.Mat) {
        isOpenCvReady = true
        clearInterval(bgWatcher)
      }
    }, 200)
  })

  return openCvLoadPromise
}

export function isOpenCvAvailable(): boolean {
  return typeof window !== 'undefined' && !!(window.cv && window.cv.Mat)
}

// Memory-managed reusable OpenCV Mats to avoid GC pauses and leaks
class OpenCvPipeline {
  private srcMat: any = null
  private grayMat: any = null
  private claheMat: any = null
  private blurredMat: any = null
  private claheObj: any = null
  private lastWidth = 0
  private lastHeight = 0

  private cleanupMats() {
    try {
      if (this.srcMat) { this.srcMat.delete(); this.srcMat = null }
      if (this.grayMat) { this.grayMat.delete(); this.grayMat = null }
      if (this.claheMat) { this.claheMat.delete(); this.claheMat = null }
      if (this.blurredMat) { this.blurredMat.delete(); this.blurredMat = null }
      if (this.claheObj) { this.claheObj.delete(); this.claheObj = null }
    } catch (_e) {
      // Ignore deletion errors on shutdown
    }
  }

  // Preprocess input frame into target canvas
  public process(
    sourceCanvas: HTMLCanvasElement,
    outputCanvas: HTMLCanvasElement,
    config: OpenCvConfig
  ): { lightingCondition: 'low' | 'normal' | 'high'; meanBrightness: number; appliedOpenCv: boolean } {
    const width = sourceCanvas.width
    const height = sourceCanvas.height

    if (width === 0 || height === 0) {
      return { lightingCondition: 'normal', meanBrightness: 128, appliedOpenCv: false }
    }

    const outCtx = outputCanvas.getContext('2d', { willReadFrequently: true })
    const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true })
    if (!outCtx || !srcCtx) {
      return { lightingCondition: 'normal', meanBrightness: 128, appliedOpenCv: false }
    }

    if (outputCanvas.width !== width || outputCanvas.height !== height) {
      outputCanvas.width = width
      outputCanvas.height = height
    }

    // Step 1: Compute mean illumination from small sampled region for real-time speed
    const sampleWidth = Math.min(width, 160)
    const sampleHeight = Math.min(height, 120)
    const sampleData = srcCtx.getImageData(0, 0, sampleWidth, sampleHeight).data
    let totalLuminance = 0
    const pixelCount = sampleWidth * sampleHeight
    for (let i = 0; i < sampleData.length; i += 4) {
      totalLuminance += 0.299 * sampleData[i] + 0.587 * sampleData[i + 1] + 0.114 * sampleData[i + 2]
    }
    const meanBrightness = totalLuminance / pixelCount
    let lightingCondition: 'low' | 'normal' | 'high' = 'normal'
    if (meanBrightness < 75) {
      lightingCondition = 'low'
    } else if (meanBrightness > 185) {
      lightingCondition = 'high'
    }

    // If OpenCV is not enabled or not loaded yet, use fast 2D canvas fallback
    if (!config.enabled || !isOpenCvAvailable()) {
      outCtx.drawImage(sourceCanvas, 0, 0)
      if (lightingCondition === 'low') {
        outCtx.globalCompositeOperation = 'screen'
        outCtx.fillStyle = 'rgba(255, 255, 255, 0.25)'
        outCtx.fillRect(0, 0, width, height)
        outCtx.globalCompositeOperation = 'source-over'
      }
      return { lightingCondition, meanBrightness, appliedOpenCv: false }
    }

    const cv = window.cv

    try {
      // Re-allocate Mats if dimensions changed
      if (this.lastWidth !== width || this.lastHeight !== height) {
        this.cleanupMats()
        this.srcMat = new cv.Mat(height, width, cv.CV_8UC4)
        this.grayMat = new cv.Mat(height, width, cv.CV_8UC1)
        this.claheMat = new cv.Mat(height, width, cv.CV_8UC1)
        this.blurredMat = new cv.Mat(height, width, cv.CV_8UC1)
        this.lastWidth = width
        this.lastHeight = height
      }

      // Read current canvas into srcMat
      const imgData = srcCtx.getImageData(0, 0, width, height)
      this.srcMat.data.set(imgData.data)

      // 1. Convert to single-channel Grayscale for contrast equalization
      cv.cvtColor(this.srcMat, this.grayMat, cv.COLOR_RGBA2GRAY)

      // 2. Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
      if (!this.claheObj) {
        this.claheObj = new cv.CLAHE(config.claheClipLimit || 2.5, new cv.Size(config.claheGridSize || 8, config.claheGridSize || 8))
      }
      this.claheObj.apply(this.grayMat, this.claheMat)

      // 3. Selective Noise Reduction
      if (config.denoise && lightingCondition === 'low') {
        const ksize = new cv.Size(3, 3)
        cv.GaussianBlur(this.claheMat, this.blurredMat, ksize, 0, 0, cv.BORDER_DEFAULT)
        cv.imshow(outputCanvas, this.blurredMat)
      } else {
        cv.imshow(outputCanvas, this.claheMat)
      }

      return { lightingCondition, meanBrightness, appliedOpenCv: true }
    } catch (err) {
      console.warn('OpenCV processing fallback:', err)
      outCtx.drawImage(sourceCanvas, 0, 0)
      return { lightingCondition, meanBrightness, appliedOpenCv: false }
    }
  }

  public destroy() {
    this.cleanupMats()
  }
}

let activePipeline: OpenCvPipeline | null = null

export function getOpenCvPipeline(): OpenCvPipeline {
  if (!activePipeline) {
    activePipeline = new OpenCvPipeline()
  }
  return activePipeline
}
