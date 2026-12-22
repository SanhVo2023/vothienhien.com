import { getPayload as initPayload } from 'payload'
import config from '@payload-config'

export function getPayload() {
  return initPayload({ config })
}
