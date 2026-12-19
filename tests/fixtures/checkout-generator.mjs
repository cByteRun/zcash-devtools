import { paymentURI } from '../../src/engine/zip321Builder.ts'
import vectors from './zip321-vectors.json' with { type: 'json' }

console.log(paymentURI(vectors.test, 'test'))
