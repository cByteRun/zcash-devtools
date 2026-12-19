import { audit } from './engine/decide.ts'
self.onmessage = ({ data }) => {
  try {
    self.postMessage(audit(data.text, data.net))
  } catch {
    self.postMessage(null)
  }
}
