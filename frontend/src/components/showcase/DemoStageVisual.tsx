'use client'

import { useEffect, useRef, useState } from 'react'
import type { DemoItem } from '@/types/showcase'

const DEFAULT_PREVIEW_SECONDS = 6

interface DemoStageVisualProps {
  demo: DemoItem
  active?: boolean
  autoPreviewVideo?: boolean
  previewSeconds?: number
  hoverZoom?: boolean
  showPlayBadge?: boolean
  playBadgePosition?: 'center' | 'right-center'
}

export function DemoStageVisual({
  demo,
  active = false,
  autoPreviewVideo = false,
  previewSeconds = DEFAULT_PREVIEW_SECONDS,
  hoverZoom = false,
  showPlayBadge = true,
  playBadgePosition = 'center',
}: DemoStageVisualProps) {
  const isVideo = demo.type === 'video'
  const canPreviewVideo = isVideo && autoPreviewVideo && Boolean(demo.sourceUrl)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [inView, setInView] = useState(true)
  const [videoReady, setVideoReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [videoError, setVideoError] = useState(false)

  useEffect(() => {
    if (!canPreviewVideo) return
    const node = containerRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.15 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [canPreviewVideo])

  // Reset to start whenever this video slide is selected or deselected.
  useEffect(() => {
    if (!canPreviewVideo) return
    const video = videoRef.current
    if (!video) return

    if (!active) {
      video.pause()
      try {
        video.currentTime = 0
      } catch {
        // Ignore seek errors before metadata is loaded
      }
      setIsPlaying(false)
      return
    }

    try {
      video.currentTime = 0
    } catch {
      // Ignore seek errors before metadata is loaded
    }
  }, [active, canPreviewVideo, demo.sourceUrl])

  useEffect(() => {
    if (!canPreviewVideo) return
    const video = videoRef.current
    if (!video) return

    if (!active || !inView) {
      video.pause()
      setIsPlaying(false)
      return
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const playPromise = video.play()
    if (playPromise) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    }
  }, [active, canPreviewVideo, inView, demo.sourceUrl])

  const handleTimeUpdate = () => {
    const video = videoRef.current
    if (!video || !active || !inView) return
    if (video.currentTime >= previewSeconds) {
      video.currentTime = 0
      if (video.paused) {
        video.play().catch(() => {})
      }
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none ${
        demo.thumbnailUrl ? 'bg-[#E8EDED]' : 'bg-[#161616]'
      }`}
    >
      {demo.thumbnailUrl ? (
        <img
          src={demo.thumbnailUrl}
          alt={demo.name}
          className={`absolute -inset-px w-[calc(100%+2px)] h-[calc(100%+2px)] max-w-none object-cover object-center ${
            hoverZoom
              ? 'transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100'
              : ''
          }`}
        />
      ) : (
        /* Architectural dark fallback when admin has not uploaded a thumbnail */
        <div className="relative w-full h-full bg-[#1C2023] overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 bottom-0 left-[22%] w-px bg-white/30" />
            <div className="absolute top-0 bottom-0 left-[54%] w-px bg-white/20" />
            <div className="absolute top-0 bottom-0 left-[82%] w-px bg-white/25" />
            <div className="absolute left-0 right-0 top-[28%] h-px bg-white/25" />
            <div className="absolute left-0 right-0 top-[62%] h-px bg-white/20" />
          </div>
          <div className="absolute right-8 top-8 sm:right-12 sm:top-10 flex flex-col items-end gap-2">
            <span className="h-[3px] w-10 bg-[#DD3333]" />
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.12em] text-white/45">
              KaizenGo {demo.typeLabel}
            </span>
          </div>
          <div className="absolute right-8 bottom-24 sm:right-12 max-w-[320px] text-right">
            <p className="text-[28px] sm:text-[36px] leading-[1.15] font-semibold tracking-[-0.02em] text-white/14">
              {demo.name}
            </p>
          </div>
        </div>
      )}

      {canPreviewVideo && !videoError && (
        <video
          ref={videoRef}
          src={demo.sourceUrl}
          poster={demo.thumbnailUrl}
          muted
          loop
          playsInline
          preload={active ? 'auto' : 'metadata'}
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          onLoadedData={() => setVideoReady(true)}
          onPlaying={() => {
            setVideoReady(true)
            setIsPlaying(true)
          }}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onError={() => {
            setVideoError(true)
            setVideoReady(false)
            setIsPlaying(false)
          }}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 motion-reduce:duration-150 ${
            videoReady && active ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {isVideo && showPlayBadge && (
        <div
          className={`pointer-events-none absolute inset-0 flex items-center transition-opacity duration-300 ${
            isPlaying ? 'opacity-0' : 'opacity-100'
          } ${
            playBadgePosition === 'right-center'
              ? 'justify-center lg:justify-end lg:pr-[24%]'
              : 'justify-center pb-14'
          }`}
          aria-hidden="true"
        >
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white/95 text-[#161616] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none">
            <svg width="18" height="20" viewBox="0 0 18 20" fill="none">
              <path d="M2.5 1.8L16.5 10L2.5 18.2V1.8Z" fill="currentColor" />
            </svg>
          </span>
        </div>
      )}
    </div>
  )
}
