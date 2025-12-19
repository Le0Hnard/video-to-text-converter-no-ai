"use client"

import { useState, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Copy, Download, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface TranscriptViewerProps {
  videoUrl: string
  transcript: string
  fileName: string
}

export function TranscriptViewer({ videoUrl, transcript, fileName }: TranscriptViewerProps) {
  const [copied, setCopied] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const { toast } = useToast()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcript)
      setCopied(true)
      toast({
        title: "Copied!",
        description: "Transcript copied to clipboard",
      })
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please try again",
        variant: "destructive",
      })
    }
  }

  const handleDownload = () => {
    const blob = new Blob([transcript], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${fileName.replace(/\.[^/.]+$/, "")}-transcript.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "Downloaded!",
      description: "Transcript saved to your device",
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {videoUrl && (
        <Card className="overflow-hidden p-0">
          <div className="bg-card-foreground/5 p-4">
            <h3 className="font-semibold text-foreground">Video Preview</h3>
          </div>
          <div className="aspect-video bg-black">
            <video ref={videoRef} src={videoUrl} controls className="h-full w-full" crossOrigin="anonymous">
              <track kind="captions" />
            </video>
          </div>
        </Card>
      )}

      <Card className={`flex flex-col ${!videoUrl ? "lg:col-span-2" : ""}`}>
        <div className="flex items-center justify-between border-b border-border p-4">
          <h3 className="font-semibold text-foreground">Extracted Transcript</h3>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopy}
              disabled={!transcript}
              className="gap-2 bg-transparent"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownload}
              disabled={!transcript}
              className="gap-2 bg-transparent"
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </div>

        <div className="flex-1 p-6">
          {transcript ? (
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap leading-relaxed text-foreground">{transcript}</p>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-center">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">No transcript available</p>
                <p className="text-xs text-muted-foreground">
                  Upload a video with embedded subtitles to extract the transcript
                </p>
              </div>
            </div>
          )}
        </div>

        {transcript && (
          <div className="border-t border-border bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {transcript.split(" ").length} words • {transcript.length} characters
            </p>
          </div>
        )}
      </Card>
    </div>
  )
}
