// 벤치마크용 번들에만 삽입한다.
{
  let bytes = 0
  self.OffscreenCanvas = new Proxy(OffscreenCanvas, {
    construct(target, args) {
      const canvas = Reflect.construct(target, args)
      bytes += canvas.width * canvas.height * 4
      return canvas
    },
  })
  const send = self.postMessage.bind(self)
  self.postMessage = (data, ...args) => {
    if (data.key === 'END')
    {
      data.canvasBytes = bytes
      bytes = 0
    }
    send(data, ...args)
  }
}
