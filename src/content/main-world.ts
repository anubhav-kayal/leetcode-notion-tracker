/**
 * Runs in the page's MAIN world so it can observe LeetCode's own fetch calls.
 * Only submissions started with "Submit" in this tab are reported: "Run"
 * results and opening old submissions are ignored.
 */
import { isSubmitUrl, submissionIdFromCheckUrl, verdictFromCode, verdictFromText } from './verdict'

interface PendingSubmit {
  code: string
  language: string
}

interface CheckResponse {
  state?: string
  status_msg?: string
  status_code?: number
  lang?: string
  status_runtime?: string
  status_memory?: string
  memory?: string
}

interface GraphqlDetails {
  statusCode?: number
  lang?: { name?: string }
  runtimeDisplay?: string
  memoryDisplay?: string
  code?: string
}

const pending = new Map<string, PendingSubmit>()

function post(type: string, data: Record<string, unknown>) {
  window.postMessage({ source: 'leettrack', type, data }, window.location.origin)
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function parseJson(body: BodyInit | null | undefined): Record<string, unknown> | null {
  if (typeof body !== 'string') return null
  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}

function report(submissionId: string, result: ReturnType<typeof verdictFromCode>, extra: {
  language?: string
  runtime?: string
  memory?: string
  code?: string
}) {
  const started = pending.get(submissionId)
  if (!started || !result) return
  pending.delete(submissionId)
  post('LEETTRACK_FETCH_SUBMISSION', {
    submissionId,
    result,
    language: extra.language || started.language,
    runtime: extra.runtime ?? '',
    memory: extra.memory ?? '',
    code: extra.code || started.code,
  })
}

async function inspect(url: string, init: RequestInit | undefined, response: Response) {
  const body = parseJson(init?.body)

  if (isSubmitUrl(url)) {
    const res = (await response.clone().json()) as { submission_id?: number | string }
    if (res?.submission_id == null) return
    const id = String(res.submission_id)
    pending.set(id, { code: String(body?.typed_code ?? ''), language: String(body?.lang ?? '') })
    post('LEETTRACK_SUBMIT_STARTED', { submissionId: id })
    return
  }

  const checkId = submissionIdFromCheckUrl(url)
  if (checkId && pending.has(checkId)) {
    const res = (await response.clone().json()) as CheckResponse
    if (res?.state !== 'SUCCESS') return
    report(checkId, verdictFromText(res.status_msg) ?? verdictFromCode(res.status_code), {
      language: res.lang,
      runtime: res.status_runtime,
      memory: res.status_memory ?? res.memory,
    })
    return
  }

  if (url.includes('/graphql') && body?.operationName === 'submissionDetails') {
    const vars = body.variables as { submissionId?: number | string } | undefined
    const id = vars?.submissionId != null ? String(vars.submissionId) : null
    if (!id || !pending.has(id)) return
    const res = (await response.clone().json()) as { data?: { submissionDetails?: GraphqlDetails } }
    const d = res?.data?.submissionDetails
    if (!d) return
    report(id, verdictFromCode(d.statusCode), {
      language: d.lang?.name,
      runtime: d.runtimeDisplay,
      memory: d.memoryDisplay,
      code: d.code,
    })
  }
}

const originalFetch = window.fetch

window.fetch = async function (...args: Parameters<typeof fetch>): Promise<Response> {
  const response = await originalFetch.apply(window, args)
  inspect(requestUrl(args[0]), args[1], response).catch(() => {
    /* never break LeetCode because of tracking */
  })
  return response
}
