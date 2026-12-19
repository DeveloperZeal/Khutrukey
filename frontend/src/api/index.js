import { USE_MOCK } from './config'
import { realApi } from './real'
import { mockApi } from './mock'

export const api = USE_MOCK ? mockApi : realApi
export { USE_MOCK, API_URL } from './config'
export { ApiError } from './http'
