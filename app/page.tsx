"use client"

import { useState } from "react"
import { VideoUploader } from "@/components/video-uploader"
import { TranscriptViewer } from "@/components/transcript-viewer"
import { FileText } from "lucide-react"

export default function Home() {
  const [videoUrl, setVideoUrl] = useState<string>("")
  const [transcript, setTranscript] = useState<string>("")
  const [fileName, setFileName] = useState<string>("")

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <FileText className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Video Transcript Extractor</h1>
              <p className="text-sm text-muted-foreground">Extract text from video subtitles and captions</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <VideoUploader
            onVideoLoad={(url, name) => {
              setVideoUrl(url)
              setFileName(name)
              setTranscript("")
            }}
            onTranscriptExtract={(text) => setTranscript(text)}
          />

          {(videoUrl || transcript) && (
            <TranscriptViewer videoUrl={videoUrl} transcript={transcript} fileName={fileName} />
          )}
        </div>
      </main>
    </div>
  )
}
