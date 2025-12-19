"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Upload, FileVideo, AlertCircle, Info } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface VideoUploaderProps {
  onVideoLoad: (url: string, fileName: string) => void
  onTranscriptExtract: (transcript: string) => void
}

export function VideoUploader({ onVideoLoad, onTranscriptExtract }: VideoUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string>("")
  const [isProcessing, setIsProcessing] = useState(false)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files))
    }
  }

  const handleFiles = async (files: File[]) => {
    setError("")
    const videoFile = files.find((f) => f.type.startsWith("video/"))

    if (!videoFile) {
      setError("Please upload a video file")
      return
    }

    const url = URL.createObjectURL(videoFile)
    onVideoLoad(url, videoFile.name)
    setIsProcessing(true)

    try {
      await extractEmbeddedTracks(url)
    } catch (err) {
      console.error("[v0] Error extracting tracks:", err)
      setError("No embedded subtitles found in this video. The video must contain subtitle tracks.")
    } finally {
      setIsProcessing(false)
    }
  }

  const extractEmbeddedTracks = async (videoUrl: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement("video")
      video.src = videoUrl
      video.crossOrigin = "anonymous"

      video.addEventListener("loadedmetadata", () => {
        console.log("[v0] Video loaded, checking for text tracks...")
        console.log("[v0] Number of text tracks:", video.textTracks.length)

        if (video.textTracks.length === 0) {
          reject(new Error("No text tracks found"))
          return
        }

        const track = video.textTracks[0]
        console.log("[v0] Text track found:", track.label, track.kind, track.language)

        if (track.mode === "disabled") {
          track.mode = "hidden"
        }

        const cues: string[] = []

        track.addEventListener("cuechange", () => {
          if (track.activeCues && track.activeCues.length > 0) {
            for (let i = 0; i < track.activeCues.length; i++) {
              const cue = track.activeCues[i] as VTTCue
              if (cue.text && !cues.includes(cue.text)) {
                cues.push(cue.text)
              }
            }
          }
        })

        const checkCues = () => {
          if (track.cues && track.cues.length > 0) {
            console.log("[v0] Total cues loaded:", track.cues.length)
            const allText: string[] = []

            for (let i = 0; i < track.cues.length; i++) {
              const cue = track.cues[i] as VTTCue
              if (cue.text) {
                const cleanText = cue.text.replace(/<[^>]+>/g, "").trim()
                if (cleanText) {
                  allText.push(cleanText)
                }
              }
            }

            if (allText.length > 0) {
              const transcript = allText.join(" ")
              console.log("[v0] Extracted transcript length:", transcript.length)
              onTranscriptExtract(transcript)
              resolve()
            } else {
              reject(new Error("No text content in tracks"))
            }
          } else {
            reject(new Error("No cues in text track"))
          }
        }

        setTimeout(checkCues, 1000)
      })

      video.addEventListener("error", (e) => {
        console.error("[v0] Video error:", e)
        reject(new Error("Failed to load video"))
      })

      video.load()
    })
  }

  return (
    <div className="space-y-6">
      <Card
        className={`border-2 border-dashed p-8 transition-colors ${
          isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="rounded-full bg-primary/10 p-4">
            <Upload className="h-8 w-8 text-primary" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-foreground">Upload Video with Subtitles</h3>
            <p className="text-sm text-muted-foreground">
              {isProcessing ? "Processing video..." : "Drag and drop your video here, or click to browse"}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={() => videoInputRef.current?.click()} className="gap-2" disabled={isProcessing}>
              <FileVideo className="h-4 w-4" />
              {isProcessing ? "Processing..." : "Choose Video"}
            </Button>
          </div>

          <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoChange} className="hidden" />

          <p className="text-xs text-muted-foreground">Supported: MP4, WebM, MOV with embedded subtitles</p>
        </div>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg bg-muted/50 p-6">
        <h4 className="mb-3 font-semibold text-foreground">How it works:</h4>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <span className="text-primary">•</span>
            <span>Upload a video file that contains embedded subtitle tracks</span>
          </li>
          <li className="flex gap-2">
            <span className="text-primary">•</span>
            <span>The app extracts embedded text tracks from the video without using AI</span>
          </li>
          <li className="flex gap-2">
            <span className="text-primary">•</span>
            <span>View, copy, or download the extracted transcript</span>
          </li>
        </ul>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Note:</strong> This app extracts text from embedded subtitle tracks in video files. Videos must have
          subtitle/caption tracks already embedded. Without AI/ML, we cannot transcribe spoken audio directly.
        </AlertDescription>
      </Alert>

      <video ref={videoRef} className="hidden" crossOrigin="anonymous" />
    </div>
  )
}
