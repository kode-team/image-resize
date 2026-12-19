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
