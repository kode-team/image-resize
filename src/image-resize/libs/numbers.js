/**
 * Get image size
 * @param {number} width original width
 * @param {number} height original height
 * @param {number} [targetWidth] target width
 * @param {number} [targetHeight] target height
 * @returns {{ width: number, height: number }}
 */
export function getImageSize(width, height, targetWidth, targetHeight)
{
  let w = width
  let h = height
  // 두 값 중 큰 축을 기준으로 하며 동률이면 높이를 사용한다.
  if (targetWidth && targetHeight)
  {
    if (targetWidth > targetHeight) targetHeight = undefined
    else targetWidth = undefined
  }
  if (targetWidth)
  {
    w = targetWidth
    h = height * (targetWidth / width)
  }
  else if (targetHeight)
  {
    w = width * (targetHeight / height)
    h = targetHeight
  }
  return {
    width: Math.max(1, w),
    height: Math.max(1, h),
  }
}

// 입력에서 읽을 사각형과 출력 크기를 분리해 첫 그리기에서만 자른다.
export function getLayout(width, height, options)
{
  const region = options.crop ? { ...options.crop } : { x: 0, y: 0, width, height }
  if (region.x + region.width > width || region.y + region.height > height)
  {
    throw new RangeError('Crop rectangle exceeds source bounds.')
  }
  const { width: w, height: h } = region
  const { width: tw, height: th, fit, withoutEnlargement } = options
  let size = getImageSize(w, h, tw, th)
  if (tw && th)
  {
    if (fit === 'contain')
    {
      size = tw / w <= th / h ? getImageSize(w, h, tw) : getImageSize(w, h, 0, th)
    }
    if (fit === 'fill') size = { width: tw, height: th }
    if (fit === 'cover')
    {
      const ratio = Math.max(tw / w, th / h)
      region.width = Math.min(w, tw / ratio)
      region.height = Math.min(h, th / ratio)
      region.x += (w - region.width) / 2
      region.y += (h - region.height) / 2
      size = { width: tw, height: th }
      if (withoutEnlargement && ratio > 1)
      {
        size = { width: region.width, height: region.height }
      }
    }
  }
  if (withoutEnlargement)
  {
    size.width = Math.min(size.width, w)
    size.height = Math.min(size.height, h)
  }
  size.width = Math.max(1, size.width)
  size.height = Math.max(1, size.height)
  return { region, size }
}
