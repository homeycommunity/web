import { Stream } from "stream"

export async function stream2buffer(
  stream: Stream
): Promise<Buffer<ArrayBuffer>> {
  return new Promise<Buffer<ArrayBuffer>>((resolve, reject) => {
    const chunks: Uint8Array[] = []

    stream.on("data", (chunk) => chunks.push(chunk))
    stream.on("end", () => resolve(Buffer.concat(chunks)))
    stream.on("error", (err) => reject(`error converting stream - ${err}`))
  })
}
