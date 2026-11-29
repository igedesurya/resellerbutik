import { apiBlob } from './api'

const cache = new Map()

export async function paintPhotos(root) {
  const images = [...root.querySelectorAll('img[data-photo]')]
  await Promise.all(images.map(async (image) => {
    const id = image.dataset.photo
    if (!id) return
    if (cache.has(id)) {
      image.src = cache.get(id)
      image.classList.remove('opacity-0')
      return
    }
    try {
      const blob = await apiBlob(`/api/photos/${id}`)
      const url = URL.createObjectURL(blob)
      cache.set(id, url)
      image.src = url
      image.classList.remove('opacity-0')
    } catch {
      image.hidden = true
    }
  }))
}
