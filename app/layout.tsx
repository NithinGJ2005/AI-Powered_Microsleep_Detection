import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Microsleep Detection System',
  description: 'Real-time microsleep detection and monitoring dashboard',
  generator: 'v0.app',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var origError = console.error;
                console.error = function() {
                  var msg = arguments[0];
                  if (typeof msg === 'string' && (
                    msg.indexOf('INFO:') !== -1 ||
                    msg.indexOf('TensorFlow Lite') !== -1 ||
                    msg.indexOf('XNNPACK') !== -1 ||
                    msg.indexOf('gl_context') !== -1 ||
                    msg.indexOf('OpenGL') !== -1 ||
                    msg.indexOf('face_landmarker') !== -1
                  )) {
                    console.info.apply(console, arguments);
                    return;
                  }
                  origError.apply(console, arguments);
                };
              })();
            `
          }}
        />
      </head>
      <body className={`font-sans antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
