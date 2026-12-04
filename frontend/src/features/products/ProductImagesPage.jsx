import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, LoaderCircle, Package, Star, Trash2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from '../auth/adminAuthContext'
import { getProductBySlug } from './adminProductService'
import {
  deleteProductImage,
  listProductImages,
  reorderProductImages,
  replaceProductImage,
  setPrimaryProductImage,
  uploadProductImages,
} from './productImageService'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const MAX_FILES_PER_BATCH = 5
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp'])
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i

function fileError(file) {
  if (file.size <= 0) return 'This file is empty.'
  if (file.size > MAX_UPLOAD_BYTES) return 'Maximum file size is 10 MiB.'
  const hasSupportedMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase())
  const mimeMissing = !file.type
  if ((!hasSupportedMime && !mimeMissing) || !ALLOWED_EXTENSIONS.test(file.name)) {
    return 'Choose a JPEG, PNG, or WebP image.'
  }
  return ''
}

function cleanupMessage(status) {
  return status === 'pending' ? ' Cloudinary cleanup is pending and will be retried.' : ''
}

export default function ProductImagesPage() {
  const { slug } = useParams()
  const { csrfToken, expireSession } = useAdminAuth()
  const [product, setProduct] = useState(null)
  const [images, setImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [selectionError, setSelectionError] = useState('')
  const [replacement, setReplacement] = useState(null)
  const [brokenImageIds, setBrokenImageIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [busyImageId, setBusyImageId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const previewUrls = useRef(new Set())

  const revokePreview = useCallback((url) => {
    if (!url || !previewUrls.current.has(url)) return
    URL.revokeObjectURL(url)
    previewUrls.current.delete(url)
  }, [])

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current.clear()
  }, [])

  useEffect(() => {
    let active = true
    getProductBySlug(slug)
      .then(async (result) => {
        if (!active) return
        if (!result) {
          setError('This product could not be found.')
          return
        }
        setProduct(result)
        setImages(result.images || [])
        try {
          const latestImages = await listProductImages(result.id)
          if (active) setImages(latestImages)
        } catch (imageError) {
          if (active && imageError instanceof ApiError && imageError.status === 401) {
            expireSession()
            return
          }
          if (active) setError(`Product loaded, but its image gallery could not be loaded: ${imageError.message}`)
        }
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Could not load this product.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [expireSession, reloadKey, slug])

  function createPreview(file) {
    const url = URL.createObjectURL(file)
    previewUrls.current.add(url)
    return url
  }

  function selectFiles(fileList) {
    selectedFiles.forEach(({ preview }) => revokePreview(preview))
    const files = Array.from(fileList || [])
    if (files.length > MAX_FILES_PER_BATCH) {
      setSelectedFiles([])
      setSelectionError(`Select no more than ${MAX_FILES_PER_BATCH} images per upload batch.`)
      return
    }
    const entries = files.map((file) => ({
      file,
      preview: createPreview(file),
      error: fileError(file),
    }))
    setSelectionError('')
    setSelectedFiles(entries)
  }

  function removeSelectedFile(index) {
    const remaining = selectedFiles.filter((_, fileIndex) => fileIndex !== index).map(({ file }) => file)
    selectFiles(remaining)
  }

  async function refreshGallery() {
    const latestImages = await listProductImages(product.id)
    setImages(latestImages)
    setBrokenImageIds(new Set())
  }

  async function refreshAfterMutation(successMessage) {
    setNotice(successMessage)
    try {
      await refreshGallery()
    } catch (refreshError) {
      if (refreshError instanceof ApiError && refreshError.status === 401) {
        expireSession()
        return
      }
      setError(`The image change succeeded, but the gallery did not refresh. ${refreshError.message || 'Reload the gallery to see the latest images.'}`)
    }
  }

  async function handleUpload(event) {
    event.preventDefault()
    if (!product || uploading || !selectedFiles.length || selectionError || selectedFiles.some((entry) => entry.error)) return
    setUploading(true)
    setError('')
    setNotice('')
    try {
      const uploaded = await uploadProductImages(product.id, selectedFiles.map(({ file }) => file), csrfToken)
      const message = `${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded.`
      selectedFiles.forEach(({ preview }) => revokePreview(preview))
      setSelectedFiles([])
      const input = document.getElementById('product-image-files')
      if (input) input.value = ''
      await refreshAfterMutation(message)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      setError(`This upload batch failed; none of its images were added. ${requestError.message || 'Please try again.'}`)
    } finally {
      setUploading(false)
    }
  }

  function selectReplacement(imageId, file) {
    if (replacement?.preview) revokePreview(replacement.preview)
    if (!file) {
      setReplacement(null)
      return
    }
    setReplacement({ imageId, file, preview: createPreview(file), error: fileError(file) })
  }

  async function handleReplace(event) {
    event.preventDefault()
    if (!replacement || replacement.error || busyImageId !== null) return
    const { imageId, file } = replacement
    setBusyImageId(imageId)
    setError('')
    setNotice('')
    try {
      const result = await replaceProductImage(product.id, imageId, file, csrfToken)
      const message = `Image replaced.${cleanupMessage(result.old_asset_cleanup)}`
      revokePreview(replacement.preview)
      setReplacement(null)
      await refreshAfterMutation(message)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      setError(requestError.message || 'Image could not be replaced.')
    } finally {
      setBusyImageId(null)
    }
  }

  async function runImageAction(image, action, successMessage) {
    if (busyImageId !== null) return
    setBusyImageId(image.id)
    setError('')
    setNotice('')
    try {
      const result = await action()
      await refreshAfterMutation(`${successMessage}${cleanupMessage(result?.asset_cleanup)}`)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      setError(requestError.message || 'The image change could not be completed.')
    } finally {
      setBusyImageId(null)
    }
  }

  function handleDelete(image) {
    if (!window.confirm('Delete this product image? This cannot be undone.')) return
    if (replacement?.imageId === image.id) {
      revokePreview(replacement.preview)
      setReplacement(null)
    }
    runImageAction(
      image,
      () => deleteProductImage(product.id, image.id, csrfToken),
      'Image deleted.',
    )
  }

  function handleSetPrimary(image) {
    runImageAction(
      image,
      () => setPrimaryProductImage(product.id, image.id, csrfToken),
      'Primary image updated.',
    )
  }

  function moveImage(image, direction) {
    const currentIndex = images.findIndex((item) => item.id === image.id)
    const nextIndex = currentIndex + direction
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= images.length || busyImageId !== null) return
    const reordered = [...images]
    ;[reordered[currentIndex], reordered[nextIndex]] = [reordered[nextIndex], reordered[currentIndex]]
    setBusyImageId(image.id)
    setError('')
    setNotice('')
    reorderProductImages(product.id, reordered.map((item) => item.id), csrfToken)
      .then(() => {
        setImages(reordered.map((item, display_order) => ({ ...item, display_order })))
        setNotice('Image order updated.')
      })
      .catch((requestError) => {
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Image order could not be updated.')
      })
      .finally(() => setBusyImageId(null))
  }

  function retry() {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  if (loading) return <p className="mx-auto max-w-6xl py-16 text-sm text-charcoal-600" aria-live="polite">Loading product images…</p>
  if (!product) {
    return (
      <section className="mx-auto max-w-6xl" aria-labelledby="image-manager-title">
        <h1 id="image-manager-title" className="font-display text-3xl text-charcoal-900">Image manager unavailable</h1>
        <p className="mt-3 rounded-md bg-danger/10 p-4 text-sm text-danger" role="alert">{error || 'The product could not be loaded.'}</p>
        <Link to="/admin/products" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to products</Link>
      </section>
    )
  }

  const invalidSelection = selectedFiles.some((entry) => entry.error)

  return (
    <section aria-labelledby="image-manager-title" className="mx-auto w-full max-w-6xl">
      <Link to={`/admin/products/${encodeURIComponent(product.slug)}`} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-600 hover:text-charcoal-900"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to product</Link>
      <div className="mb-7 mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Products</p>
        <h1 id="image-manager-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">Product images</h1>
        <p className="mt-2 text-sm text-charcoal-600">{product.name} · {images.length} image{images.length === 1 ? '' : 's'}</p>
      </div>

      {notice && <p className="mb-4 rounded-md bg-success/10 px-4 py-3 text-sm text-success" role="status">{notice}</p>}
      {error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger" role="alert"><span>{error}</span><button type="button" onClick={retry} className="font-semibold underline underline-offset-2">Reload gallery</button></div>}

      <form onSubmit={handleUpload} className="rounded-lg border border-charcoal-900/10 bg-white p-5 shadow-card/40 sm:p-7">
        <div>
          <h2 className="font-display text-2xl text-charcoal-900">Add images</h2>
          <p className="mt-1 text-sm leading-6 text-charcoal-600">Choose up to {MAX_FILES_PER_BATCH} JPEG, PNG, or WebP files. Each file can be up to 10 MiB. The server checks the actual image content before storing it.</p>
        </div>
        <label htmlFor="product-image-files" className="mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-charcoal-900/25 bg-cream-50 px-5 text-center hover:border-gold-500">
          <ImagePlus className="h-6 w-6 text-gold-600" aria-hidden="true" />
          <span className="mt-2 text-sm font-medium text-charcoal-800">Select product images</span>
          <span className="mt-1 text-xs text-charcoal-400">Multiple files supported</span>
        </label>
        <input id="product-image-files" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple className="sr-only" onChange={(event) => selectFiles(event.target.files)} />

        {selectionError && <p className="mt-3 text-sm text-danger" role="alert">{selectionError}</p>}
        {selectedFiles.length > 0 && (
          <>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Selected image previews">
              {selectedFiles.map(({ file, preview, error: fileIssue }, index) => (
                <li key={`${file.name}-${file.size}-${index}`} className="overflow-hidden rounded-md border border-charcoal-900/10 bg-cream-50">
                  <img src={preview} alt={`Preview of ${file.name}`} className="aspect-square w-full object-cover" />
                  <div className="p-2.5">
                    <p className="truncate text-xs font-medium text-charcoal-800" title={file.name}>{file.name}</p>
                    <p className="mt-1 text-[0.65rem] text-charcoal-400">{(file.size / (1024 * 1024)).toFixed(1)} MiB</p>
                    {fileIssue && <p className="mt-1 text-xs text-danger" role="alert">{fileIssue}</p>}
                    <button type="button" onClick={() => removeSelectedFile(index)} className="mt-2 min-h-8 text-xs font-medium text-danger underline underline-offset-2">Remove</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button type="button" disabled={uploading} onClick={() => selectFiles([])} className="min-h-10 rounded-md border border-charcoal-900/20 px-4 text-sm font-medium text-charcoal-800 disabled:opacity-50">Clear selection</button>
              <button type="submit" disabled={uploading || invalidSelection || Boolean(selectionError)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 hover:bg-charcoal-800 disabled:cursor-wait disabled:opacity-60">
                {uploading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{uploading ? 'Uploading images…' : `Upload ${selectedFiles.length} image${selectedFiles.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </>
        )}
      </form>

      <div className="mt-9">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><h2 className="font-display text-2xl text-charcoal-900">Gallery</h2><p className="mt-1 text-xs text-charcoal-400">Move images to change display order. Select a primary image for the catalogue cover.</p></div>
        </div>
        {images.length === 0 ? (
          <div className="rounded-lg border border-dashed border-charcoal-900/15 bg-white px-5 py-12 text-center">
            <Package className="mx-auto h-8 w-8 text-gold-600" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl text-charcoal-900">No images added</h3>
            <p className="mt-1 text-sm text-charcoal-600">Choose one or more images above to build this product’s gallery.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image, index) => (
              <li key={image.id} className="overflow-hidden rounded-lg border border-charcoal-900/10 bg-white shadow-card/40">
                <div className="relative aspect-square bg-cream-100">
                  {image.secure_url && !brokenImageIds.has(image.id)
                    ? <img src={image.thumbnail_url || image.secure_url} alt={`${product.name}, image ${index + 1}`} loading="lazy" onError={() => setBrokenImageIds((current) => new Set(current).add(image.id))} className="h-full w-full object-cover" />
                    : <div className="flex h-full flex-col items-center justify-center gap-2 text-charcoal-400"><Package className="h-8 w-8" aria-hidden="true" /><span className="text-xs">Image unavailable</span></div>}
                  {image.is_primary && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-cream-50/95 px-2.5 py-1 text-xs font-medium text-charcoal-900"><Star className="h-3 w-3 fill-gold-500 text-gold-600" aria-hidden="true" /> Primary</span>}
                  <span className="absolute bottom-2 right-2 rounded-full bg-charcoal-900/75 px-2 py-1 text-[0.65rem] text-white">{index + 1} / {images.length}</span>
                </div>
                {replacement?.imageId === image.id && (
                  <div className="border-b border-charcoal-900/10 p-3">
                    <img src={replacement.preview} alt="Replacement preview" className="aspect-[4/3] w-full rounded object-cover" />
                    <p className="mt-2 truncate text-xs text-charcoal-600">{replacement.file.name}</p>
                    {replacement.error && <p className="mt-1 text-xs text-danger" role="alert">{replacement.error}</p>}
                    <div className="mt-2 flex gap-2">
                      <button type="button" disabled={busyImageId !== null || Boolean(replacement.error)} onClick={handleReplace} className="min-h-9 flex-1 rounded bg-charcoal-900 px-2 text-xs font-medium text-cream-50 disabled:opacity-50">{busyImageId === image.id ? 'Replacing…' : 'Replace image'}</button>
                      <button type="button" disabled={busyImageId !== null} onClick={() => { revokePreview(replacement.preview); setReplacement(null) }} className="min-h-9 rounded border border-charcoal-900/20 px-2 text-xs disabled:opacity-50">Cancel</button>
                    </div>
                  </div>
                )}
                <div className="space-y-3 p-3">
                  <p className="text-xs text-charcoal-400">{image.width} × {image.height} · {image.content_type}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" aria-label={`Move image ${index + 1} earlier`} disabled={busyImageId !== null || index === 0} onClick={() => moveImage(image, -1)} className="grid h-9 w-9 place-items-center rounded border border-charcoal-900/15 text-charcoal-700 disabled:opacity-35"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Move image ${index + 1} later`} disabled={busyImageId !== null || index === images.length - 1} onClick={() => moveImage(image, 1)} className="grid h-9 w-9 place-items-center rounded border border-charcoal-900/15 text-charcoal-700 disabled:opacity-35"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                    {!image.is_primary && <button type="button" disabled={busyImageId !== null} onClick={() => handleSetPrimary(image)} className="min-h-9 rounded border border-charcoal-900/15 px-2.5 text-xs font-medium text-charcoal-800 disabled:opacity-50">Set primary</button>}
                  </div>
                  <div className="flex items-center justify-between border-t border-charcoal-900/10 pt-2">
                    <label htmlFor={`replace-image-${image.id}`} className={`inline-flex min-h-9 cursor-pointer items-center text-xs font-medium text-gold-600 hover:underline ${busyImageId !== null ? 'pointer-events-none opacity-50' : ''}`}>Choose replacement</label>
                    <input id={`replace-image-${image.id}`} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" className="sr-only" disabled={busyImageId !== null} onChange={(event) => { selectReplacement(image.id, event.target.files?.[0]); event.target.value = '' }} />
                    <button type="button" disabled={busyImageId !== null} onClick={() => handleDelete(image)} aria-label={`Delete image ${index + 1}`} className="grid h-9 w-9 place-items-center rounded text-danger hover:bg-danger/5 disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
