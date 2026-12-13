import { basisGlue } from '../../apps/web/vite.config.ts'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'

test('Basis decodes all six surface maps without runtime JS compilation', async () => {
  const wasmBinary = readFileSync('node_modules/three/examples/jsm/libs/basis/basis_transcoder.wasm')
  const basis = runInNewContext(
    basisGlue() + '\nBASIS',
    { TextDecoder, TextEncoder, console, wasmBinary },
    { contextCodeGeneration: { strings: false, wasm: true } },
  )
  const module = await basis({ wasmBinary })
  module.initializeBasis()
  const paths = readdirSync('apps/web/public').filter((n) => n.endsWith('.ktx2'))
  assert.equal(paths.length, 6)
  for (const path of paths) {
    const decode = new module.KTX2File(new Uint8Array(readFileSync('apps/web/public/' + path)))
    try {
      assert(decode.isValid() && decode.isETC1S() && decode.startTranscoding(), path)
      for (let mip = 0; mip < decode.getLevels(); mip++) {
        const { origWidth, origHeight } = decode.getImageLevelInfo(mip, 0, 0)
        const bytes = new Uint8Array(decode.getImageTranscodedSizeInBytes(mip, 0, 0, 13))
        assert.equal(bytes.length, origWidth * origHeight * 4)
        assert(decode.transcodeImage(bytes, mip, 0, 0, 13, 0, -1, -1), path)
      }
    } finally {
      decode.close()
      decode.delete()
    }
  }
})
