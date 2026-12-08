'use client'

import { useEffect, useRef, useState } from 'react'

interface NetworkInformation {
  saveData?: boolean
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g'
  downlink?: number
}

declare global {
  interface Navigator {
    connection?: NetworkInformation
  }
}

const POSTER_SRC = '/assets/hero-bg-poster.jpg?v=3'
const DESKTOP_VIDEO_SRC = '/assets/hero-bg.mp4?v=3'
const MOBILE_VIDEO_SRC = '/assets/hero-bg-mobile.mp4?v=3'

function pickVideoSource(): string | null {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const connection = navigator.connection
  if (connection?.saveData) return null
  if (connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return null

  const isConstrainedNetwork =
    connection?.effectiveType === '3g' ||
    (typeof connection?.downlink === 'number' && connection.downlink > 0 && connection.downlink < 1.5)

  if (isConstrainedNetwork || window.innerWidth < 768) {
    return MOBILE_VIDEO_SRC
  }
  return DESKTOP_VIDEO_SRC
}

export function HeroBackgroundVideo() {
  const [videoSrc, setVideoSrc] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    setVideoSrc(pickVideoSource())
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoSrc) return

    // Pause offscreen to save bandwidth and decoding CPU on slow devices.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: 0.05 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [videoSrc])

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <img
        src={POSTER_SRC}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 block w-full h-full object-cover object-center"
      />
      {videoSrc && (
        <video
          ref={videoRef}
          src={videoSrc}
          poster={POSTER_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          onCanPlay={() => setReady(true)}
          onError={() => setReady(false)}
          className={`absolute inset-0 block w-full h-full object-cover object-center transition-opacity duration-500 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  )
}
