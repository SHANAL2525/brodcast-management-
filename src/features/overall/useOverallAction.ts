import { useSearchParams } from 'react-router-dom'

export function useOverallAction() {
  const [params, setParams] = useSearchParams()
  return { action: params.get('action'), programmeId: params.get('programme'), entryId: params.get('id'),
    close: () => setParams({}, { replace: true }) }
}
