'use client'

import { useEffect, useRef, useState } from 'react'

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const
const IDLE_HIDE_MS = 2600

interface VideoPlayerProps {
  src: string
  poster?: string
  title: string
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const progressRef = useRef<HTMLDivElement | null>(null)
  const volumeSliderRef = useRef<HTMLDivElement | null>(null)
  const settingsRef = useRef<HTMLDivElement | null>(null)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [isEnded, setIsEnded] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedPercent, setBufferedPercent] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<number>(1)
  const [showRemaining, setShowRemaining] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [pipSupported, setPipSupported] = useState(false)
  const [isPip, setIsPip] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)

  const [isScrubbing, setIsScrubbing] = useState(false)
  const [hoverPercent, setHoverPercent] = useState<number | null>(null)
  const [volumeOpen, setVolumeOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const clearIdleTimer = () => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
  }

  const scheduleHideControls = () => {
    clearIdleTimer()
    const video = videoRef.current
    if (!video || video.paused || settingsOpen || isScrubbing) {
      setControlsVisible(true)
      return
    }
    idleTimerRef.current = setTimeout(() => {
      setControlsVisible(false)
      setVolumeOpen(false)
    }, IDLE_HIDE_MS)
  }

  const revealControls = () => {
    setControlsVisible(true)
    scheduleHideControls()
  }

  useEffect(() => {
    setPipSupported(
      typeof document !== 'undefined' &&
        'pictureInPictureEnabled' in document &&
        Boolean(document.pictureInPictureEnabled),
    )

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    const video = videoRef.current
    const onEnterPip = () => setIsPip(true)
    const onLeavePip = () => setIsPip(false)

    document.addEventListener('fullscreenchange', onFullscreenChange)
    video?.addEventListener('enterpictureinpicture', onEnterPip)
    video?.addEventListener('leavepictureinpicture', onLeavePip)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      video?.removeEventListener('enterpictureinpicture', onEnterPip)
      video?.removeEventListener('leavepictureinpicture', onLeavePip)
      clearIdleTimer()
    }
  }, [])

  useEffect(() => {
    if (!settingsOpen) return
    const onOutsidePointer = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsidePointer)
    return () => document.removeEventListener('mousedown', onOutsidePointer)
  }, [settingsOpen])

  useEffect(() => {
    if (!isPlaying || settingsOpen || isScrubbing) {
      clearIdleTimer()
      setControlsVisible(true)
      return
    }
    scheduleHideControls()
  }, [isPlaying, settingsOpen, isScrubbing])

  const updateBuffered = (video: HTMLVideoElement) => {
    if (!video.duration || video.buffered.length === 0) return
    const end = video.buffered.end(video.buffered.length - 1)
    setBufferedPercent(Math.min(100, Math.max(0, (end / video.duration) * 100)))
  }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused || video.ended) {
      if (video.ended) {
        video.currentTime = 0
      }
      video.play().catch(() => {})
    } else {
      video.pause()
    }
    revealControls()
  }

  const seekBy = (delta: number) => {
    const video = videoRef.current
    if (!video || !video.duration) return
    const next = Math.min(video.duration, Math.max(0, video.currentTime + delta))
    video.currentTime = next
    setCurrentTime(next)
    revealControls()
  }

  const seekToClientX = (clientX: number) => {
    const bar = progressRef.current
    const video = videoRef.current
    if (!bar || !video || !duration) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    const nextTime = ratio * duration
    video.currentTime = nextTime
    setCurrentTime(nextTime)
    setHoverPercent(ratio * 100)
  }

  const handleProgressPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsScrubbing(true)
    seekToClientX(event.clientX)
  }

  const handleProgressPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const bar = progressRef.current
    if (!bar) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    setHoverPercent(ratio * 100)
    if (isScrubbing) {
      seekToClientX(event.clientX)
    }
  }

  const handleProgressPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      event.currentTarget.releasePointerCapture(event.pointerId)
      setIsScrubbing(false)
    }
  }

  const applyVolume = (nextVolume: number) => {
    const video = videoRef.current
    if (!video) return
    const clamped = Math.min(1, Math.max(0, nextVolume))
    video.volume = clamped
    video.muted = clamped === 0
    setVolume(clamped)
    setIsMuted(clamped === 0)
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    if (video.muted || video.volume === 0) {
      const restored = volume > 0 ? volume : 0.8
      video.muted = false
      video.volume = restored
      setVolume(restored)
      setIsMuted(false)
    } else {
      video.muted = true
      setIsMuted(true)
    }
    revealControls()
  }

  const updateVolumeFromClientY = (clientY: number) => {
    const slider = volumeSliderRef.current
    if (!slider) return
    const rect = slider.getBoundingClientRect()
    const ratio = 1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    applyVolume(ratio)
  }

  const handleSelectRate = (rate: number) => {
    const video = videoRef.current
    if (!video) return
    video.playbackRate = rate
    setPlaybackRate(rate)
    setSettingsOpen(false)
    revealControls()
  }

  const togglePip = async () => {
    const video = videoRef.current
    if (!video || !pipSupported) return
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await video.requestPictureInPicture()
      }
    } catch {
      // Ignore browser PiP rejection
    }
  }

  const toggleFullscreen = async () => {
    const container = containerRef.current
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    if (!container) return

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (container.requestFullscreen) {
        await container.requestFullscreen()
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen()
      }
    } catch {
      // Ignore fullscreen rejection
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key === ' ' || key === 'k') {
      event.preventDefault()
      togglePlay()
    } else if (key === 'arrowleft' || key === 'j') {
      event.preventDefault()
      seekBy(-10)
    } else if (key === 'arrowright' || key === 'l') {
      event.preventDefault()
      seekBy(10)
    } else if (key === 'm') {
      event.preventDefault()
      toggleMute()
    } else if (key === 'f') {
      event.preventDefault()
      void toggleFullscreen()
    } else if (key === 'arrowup') {
      event.preventDefault()
      applyVolume((isMuted ? 0 : volume) + 0.1)
      revealControls()
    } else if (key === 'arrowdown') {
      event.preventDefault()
      applyVolume((isMuted ? 0 : volume) - 0.1)
      revealControls()
    }
  }

  const playedPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const effectiveVolume = isMuted ? 0 : volume
  const remainingTime = Math.max(0, duration - currentTime)
  const previewTime = hoverPercent !== null && duration > 0 ? (hoverPercent / 100) * duration : 0
  const showCenterPlay = !isPlaying && !isBuffering

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label={`Trình phát video: ${title}`}
      onKeyDown={handleKeyDown}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        setVolumeOpen(false)
        if (isPlaying && !settingsOpen && !isScrubbing) {
          setControlsVisible(false)
        }
      }}
      className={`group/player relative w-full aspect-video bg-[#0C0D0E] overflow-hidden select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] ${
        isFullscreen ? 'rounded-none' : 'rounded-[24px] lg:rounded-[28px]'
      }`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onDoubleClick={() => void toggleFullscreen()}
        onLoadedMetadata={(e) => {
          const video = e.currentTarget
          setDuration(video.duration || 0)
          updateBuffered(video)
        }}
        onTimeUpdate={(e) => {
          if (!isScrubbing) {
            setCurrentTime(e.currentTarget.currentTime)
          }
          updateBuffered(e.currentTarget)
        }}
        onProgress={(e) => updateBuffered(e.currentTarget)}
        onPlay={() => {
          setIsPlaying(true)
          setHasStarted(true)
          setIsEnded(false)
        }}
        onPause={() => {
          setIsPlaying(false)
          setIsBuffering(false)
        }}
        onEnded={() => {
          setIsPlaying(false)
          setIsEnded(true)
          setControlsVisible(true)
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* Buffering spinner */}
      {isBuffering && (
        <div
          aria-label="Đang tải video"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
        >
          <span className="w-11 h-11 rounded-full border-[3px] border-white/25 border-t-white animate-spin" />
        </div>
      )}

      {/* Video.js v10 style center play overlay with scale + blur + opacity transition */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-opacity ${
          showCenterPlay
            ? 'opacity-100 scale-100 blur-0'
            : 'opacity-0 scale-90 blur-[4px]'
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isEnded ? 'Phát lại video' : 'Phát video'}
          tabIndex={showCenterPlay ? 0 : -1}
          className={`inline-flex items-center justify-center w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#161616]/72 hover:bg-[#DD3333] active:scale-95 backdrop-blur-[16px] border border-white/20 text-white transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            showCenterPlay ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {isEnded ? (
            <svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <path d="M9 1a7.98 7.98 0 0 0-6.132 2.867l-1.441-1.44A.25.25 0 0 0 1 2.604V6.75c0 .138.112.25.25.25h4.146a.25.25 0 0 0 .177-.427L4.29 5.29A5.99 5.99 0 0 1 9 3a6 6 0 1 1-6 6H1a8 8 0 1 0 8-8Z" />
            </svg>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="translate-x-[1.5px]"
              aria-hidden="true"
            >
              <path d="M7.5 4.8a1 1 0 0 1 1.52-.85l11.2 6.8a1 1 0 0 1 0 1.7l-11.2 6.8a1 1 0 0 1-1.52-.85V4.8Z" />
            </svg>
          )}
        </button>
      </div>

      {/* Floating Video.js v10 Pill Control Bar */}
      <div
        className={`absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4 z-30 transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-opacity ${
          controlsVisible || !hasStarted
            ? 'opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 scale-[0.985] blur-[4px] pointer-events-none'
        }`}
      >
        <div className="h-[44px] px-1 rounded-full bg-[#161616]/70 backdrop-blur-[16px] backdrop-saturate-125 ring-1 ring-white/14 shadow-[0_2px_10px_rgba(0,0,0,0.35)] flex items-center gap-1 sm:gap-1.5 text-white">
          {/* Play / Pause / Replay */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Tạm dừng' : isEnded ? 'Phát lại' : 'Phát'}
            className="relative inline-flex items-center justify-center w-[36px] h-[36px] rounded-full text-white hover:bg-white/14 active:scale-[0.95] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isPlaying ? (
              <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <rect x="3.5" y="2.5" width="4" height="13" rx="1.2" />
                <rect x="10.5" y="2.5" width="4" height="13" rx="1.2" />
              </svg>
            ) : isEnded ? (
              <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <path d="M9 1a7.98 7.98 0 0 0-6.132 2.867l-1.441-1.44A.25.25 0 0 0 1 2.604V6.75c0 .138.112.25.25.25h4.146a.25.25 0 0 0 .177-.427L4.29 5.29A5.99 5.99 0 0 1 9 3a6 6 0 1 1-6 6H1a8 8 0 1 0 8-8Z" />
              </svg>
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 18 18"
                fill="currentColor"
                className="translate-x-[1px]"
                aria-hidden="true"
              >
                <path d="M4.2 2.9a.9.9 0 0 1 1.37-.77l9.2 5.6a.9.9 0 0 1 0 1.54l-9.2 5.6a.9.9 0 0 1-1.37-.77V2.9Z" />
              </svg>
            )}
          </button>

          {/* Volume button + vertical glass popover slider (Video.js v10 style) */}
          <div
            className="relative shrink-0"
            onMouseEnter={() => setVolumeOpen(true)}
            onMouseLeave={() => setVolumeOpen(false)}
          >
            {/* Hover safe-area bridge + vertical volume pill popup */}
            <div
              className={`absolute left-1/2 bottom-full pb-2.5 -translate-x-1/2 origin-bottom transition-[opacity,transform,filter] duration-150 ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-opacity ${
                volumeOpen
                  ? 'opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto'
                  : 'opacity-0 translate-y-1.5 scale-95 blur-[4px] pointer-events-none'
              }`}
            >
              <div className="w-[36px] h-[108px] py-3 rounded-full bg-[#161616]/80 backdrop-blur-[16px] backdrop-saturate-125 ring-1 ring-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.35)] flex items-center justify-center">
                <div
                  ref={volumeSliderRef}
                  role="slider"
                  tabIndex={volumeOpen ? 0 : -1}
                  aria-label="Âm lượng"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(effectiveVolume * 100)}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    updateVolumeFromClientY(e.clientY)
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons === 1) {
                      updateVolumeFromClientY(e.clientY)
                    }
                  }}
                  className="relative w-5 h-full flex items-center justify-center cursor-pointer"
                >
                  <div className="relative w-[4px] h-full rounded-full bg-white/25">
                    <div
                      className="absolute inset-x-0 bottom-0 rounded-full bg-white"
                      style={{ height: `${effectiveVolume * 100}%` }}
                    />
                    <span
                      className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 w-[12px] h-[12px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                      style={{ bottom: `${effectiveVolume * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={effectiveVolume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
              className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-full text-white hover:bg-white/14 active:scale-[0.95] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {effectiveVolume === 0 ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" fill="currentColor" />
                  <path d="m22 9-6 6" />
                  <path d="m16 9 6 6" />
                </svg>
              ) : effectiveVolume < 0.5 ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" fill="currentColor" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" fill="currentColor" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>
          </div>

          {/* Current time */}
          <time className="px-1.5 text-[12px] sm:text-[13px] leading-[16px] font-medium text-white/95 tabular-nums shrink-0">
            {formatTime(currentTime)}
          </time>

          {/* Interactive Progress Slider with buffer bar, hover tooltip, and spring-reveal thumb */}
          <div
            ref={progressRef}
            role="slider"
            tabIndex={0}
            aria-label="Tiến độ phát video"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(currentTime)}
            aria-valuetext={`${formatTime(currentTime)} trên ${formatTime(duration)}`}
            onPointerDown={handleProgressPointerDown}
            onPointerMove={handleProgressPointerMove}
            onPointerUp={handleProgressPointerUp}
            onPointerLeave={() => {
              if (!isScrubbing) setHoverPercent(null)
            }}
            className="group/slider relative flex-1 h-[32px] mx-1 flex items-center cursor-pointer touch-none focus:outline-none"
          >
            {/* Hover time preview pill */}
            {hoverPercent !== null && duration > 0 && (
              <div
                style={{ left: `${Math.min(96, Math.max(4, hoverPercent))}%` }}
                className="pointer-events-none absolute bottom-full mb-2.5 -translate-x-1/2 px-2.5 py-1 rounded-full bg-[#161616]/85 backdrop-blur-[16px] ring-1 ring-white/15 text-[12px] leading-[15px] font-medium text-white tabular-nums whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
              >
                {formatTime(previewTime)}
              </div>
            )}

            {/* Track */}
            <div className="relative w-full h-[4px] group-hover/slider:h-[6px] rounded-full bg-white/22 transition-[height] duration-150 ease-[cubic-bezier(0,0,0.2,1)] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-white/30"
                style={{ width: `${bufferedPercent}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#DD3333]"
                style={{ width: `${playedPercent}%` }}
              />
            </div>

            {/* Thumb (hidden at rest, pops smoothly on hover / scrub / focus like Video.js v10) */}
            <span
              style={{ left: `${playedPercent}%` }}
              className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[12px] h-[12px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.5)] transition-[opacity,transform] duration-100 ease-[cubic-bezier(0,0,0.2,1)] ${
                isScrubbing
                  ? 'opacity-100 scale-90'
                  : 'opacity-0 scale-75 group-hover/slider:opacity-100 group-hover/slider:scale-100 group-focus-visible/slider:opacity-100 group-focus-visible/slider:scale-100'
              }`}
            />
          </div>

          {/* Remaining / Total time toggle */}
          <button
            type="button"
            onClick={() => setShowRemaining((prev) => !prev)}
            aria-label={showRemaining ? 'Hiển thị tổng thời lượng' : 'Hiển thị thời gian còn lại'}
            className="hidden sm:inline-flex items-center px-1.5 h-[32px] rounded-full text-[13px] leading-[16px] font-medium text-white/85 hover:text-white tabular-nums shrink-0 cursor-pointer transition-colors"
          >
            {showRemaining && duration > 0 ? `-${formatTime(remainingTime)}` : formatTime(duration)}
          </button>

          {/* Settings Menu (Playback Speed) */}
          <div ref={settingsRef} className="relative shrink-0">
            <div
              role="menu"
              aria-label="Tốc độ phát"
              className={`absolute right-0 bottom-full mb-3 w-[168px] p-1.5 rounded-[18px] bg-[#161616]/85 backdrop-blur-[16px] backdrop-saturate-125 ring-1 ring-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.45)] origin-bottom-right transition-[opacity,transform,filter] duration-150 ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-opacity ${
                settingsOpen
                  ? 'opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto'
                  : 'opacity-0 translate-y-1.5 scale-95 blur-[4px] pointer-events-none'
              }`}
            >
              <p className="px-2.5 py-1.5 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-white/55">
                Tốc độ phát
              </p>
              <div className="flex flex-col gap-0.5">
                {PLAYBACK_RATES.map((rate) => {
                  const isSelected = playbackRate === rate
                  return (
                    <button
                      key={rate}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      tabIndex={settingsOpen ? 0 : -1}
                      onClick={() => handleSelectRate(rate)}
                      className={`w-full flex items-center justify-between px-2.5 h-[34px] rounded-[11px] text-[13px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/16 text-white'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span>{rate === 1 ? 'Chuẩn (1x)' : `${rate}x`}</span>
                      {isSelected && (
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Cài đặt tốc độ phát"
              aria-expanded={settingsOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center justify-center w-[36px] h-[36px] rounded-full text-white hover:bg-white/14 active:scale-[0.95] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                settingsOpen ? 'bg-white/16' : ''
              }`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-transform duration-200 ${settingsOpen ? 'rotate-45' : 'rotate-0'}`}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>
          </div>

          {/* Picture-in-Picture */}
          {pipSupported && (
            <button
              type="button"
              onClick={() => void togglePip()}
              aria-label={isPip ? 'Thoát hình trong hình' : 'Hình trong hình'}
              className="hidden sm:inline-flex items-center justify-center w-[36px] h-[36px] rounded-full text-white hover:bg-white/14 active:scale-[0.95] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2.5" />
                <rect x="12" y="11" width="7" height="5.5" rx="1" fill="currentColor" />
              </svg>
            </button>
          )}

          {/* Fullscreen */}
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-full text-white hover:bg-white/14 active:scale-[0.95] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0,0,0.2,1)] shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isFullscreen ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
