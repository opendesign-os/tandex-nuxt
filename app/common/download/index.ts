export function download(file: { name: string; content: Blob }) {
  const url = URL.createObjectURL(file.content)
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(url))
}
