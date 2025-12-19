"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Upload, FileVideo, FileText, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface VideoUploaderProps {
  onVideoLoad: (url: string, fileName: string) => void
  onTranscriptExtract: (transcript: string) => void
}

export function VideoUploader({ onVideoLoad, onTranscriptExtract }: VideoUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string>("")
  const videoInputRef = useRef<HTMLInputElement>(null)
  const captionInputRef = useRef<HTMLInputElement>(null)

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

  const handleCaptionChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      try {
        const text = await file.text()
        const parsed = parseCaptionFile(text, file.name)
        onTranscriptExtract(parsed)
        setError("")
      } catch (err) {
        setError("Failed to parse caption file")
      }
    }
  }

  const handleFiles = async (files: File[]) => {
    setError("")

    const videoFile = files.find((f) => f.type.startsWith("video/"))
    const captionFile = files.find(
      (f) => f.name.endsWith(".srt") || f.name.endsWith(".vtt") || f.name.endsWith(".webvtt"),
    )

    if (videoFile) {
      const url = URL.createObjectURL(videoFile)
      onVideoLoad(url, videoFile.name)

      // Try to extract embedded tracks
      await extractEmbeddedTracks(videoFile)
    }

    if (captionFile) {
      try {
        const text = await captionFile.text()
        const parsed = parseCaptionFile(text, captionFile.name)
        onTranscriptExtract(parsed)
      } catch (err) {
        setError("Failed to parse caption file")
      }
    }

    if (!videoFile && !captionFile) {
      setError("Please upload a video file or caption file (.srt, .vtt)")
    }
  }

  const extractEmbeddedTracks = async (file: File) => {
    // This is a placeholder - browser APIs don't provide direct access to embedded tracks
    // Users would need to upload the video and we can detect track elements
    return null
  }

  const parseCaptionFile = (content: string, fileName: string): string => {
    const isVTT = fileName.endsWith(".vtt") || fileName.endsWith(".webvtt")
    const isSRT = fileName.endsWith(".srt")

    if (isVTT) {
      return parseVTT(content)
    } else if (isSRT) {
      return parseSRT(content)
    }

    return content
  }

  const parseVTT = (content: string): string => {
    // Remove WEBVTT header and metadata
    const lines = content.split("\n")
    const textLines: string[] = []
    let skipNext = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()

      // Skip WEBVTT header
      if (line.startsWith("WEBVTT")) continue

      // Skip NOTE blocks
      if (line.startsWith("NOTE")) {
        skipNext = true
        continue
      }

      // Skip timestamp lines
      if (line.includes("-->")) {
        skipNext = false
        continue
      }

      // Skip cue identifiers (numbers or IDs before timestamps)
      if (line && !line.includes("-->") && i + 1 < lines.length && lines[i + 1].includes("-->")) {
        continue
      }

      // Skip empty lines
      if (!line) {
        skipNext = false
        continue
      }

      // Add text lines
      if (!skipNext && line) {
        // Remove VTT tags like <v Speaker>
        const cleanLine = line.replace(/<[^>]+>/g, "").trim()
        if (cleanLine) {
          textLines.push(cleanLine)
        }
      }
    }

    return textLines.join(" ")
  }

  const parseSRT = (content: string): string => {
    // SRT format: number, timestamp, text, blank line
    const lines = content.split("\n")
    const textLines: string[] = []

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()

      // Skip sequence numbers
      if (/^\d+$/.test(line)) continue

      // Skip timestamp lines
      if (line.includes("-->")) continue

      // Skip empty lines
      if (!line) continue

      // Add text lines
      textLines.push(line)
    }

    return textLines.join(" ")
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
            <h3 className="text-lg font-semibold text-foreground">Upload Video or Caption File</h3>
            <p className="text-sm text-muted-foreground">Drag and drop your files here, or click to browse</p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={() => videoInputRef.current?.click()} className="gap-2">
              <FileVideo className="h-4 w-4" />
              Choose Video
            </Button>

            <Button onClick={() => captionInputRef.current?.click()} variant="outline" className="gap-2">
              <FileText className="h-4 w-4" />
              Choose Captions
            </Button>
          </div>

          <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoChange} className="hidden" />

          <input
            ref={captionInputRef}
            type="file"
            accept=".srt,.vtt,.webvtt"
            onChange={handleCaptionChange}
            className="hidden"
          />

          <p className="text-xs text-muted-foreground">Supported: MP4, WebM, MOV + SRT, VTT caption files</p>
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
            <span>Upload a video file with embedded subtitles or a separate caption file (.srt, .vtt)</span>
          </li>
          <li className="flex gap-2">
            <span className="text-primary">•</span>
            <span>The app extracts text from caption files without using AI</span>
          </li>
          <li className="flex gap-2">
            <span className="text-primary">•</span>
            <span>View, copy, or download the extracted transcript</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
