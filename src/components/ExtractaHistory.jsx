import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../services/api'

export default function ExtractaHistory({ refreshKey = '' }) {
  const [reports, setReports] = useState([])
  const [filters, setFilters] = useState({ q: '', status: '', offset: 0 })
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    api.get('/api/extracta/lotes', { params: { limit: 20, offset: filters.offset,
      q: filters.q || undefined, document_status: filters.status || undefined }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) { setReports(data); setMore(data.length === 20); setError('') } })
      .catch((err) => { if (!controller.signal.aborted) setError(getErrorMessage(err)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filters, refreshKey])
  return <section className="content-card">
    <div className="section-heading"><div><span className="eyebrow">Histórico persistente</span><h2>Lotes Extracta</h2></div></div>
    <form className="extracta-filters" onSubmit={(event) => { event.preventDefault(); setFilters({ q: query.trim(), status, offset: 0 }) }}>
      <label className="field"><span>Buscar arquivo, pedido ou EDI</span><input maxLength={120} value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <label className="field"><span>Situação do documento</span><select value={status} onChange={(event) => setStatus(event.target.value)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="button button-primary" type="submit" disabled={loading}>Buscar</button>
      <button className="button button-secondary" type="button" disabled={loading} onClick={() => { setQuery(''); setStatus(''); setFilters({ q: '', status: '', offset: 0 }) }}>Limpar filtros</button>
    </form>
    <p className="extracta-filter-hint">A busca encontra lotes com documentos correspondentes. Ao abrir, o lote completo permanece disponível.</p>
    {error && <p role="alert" className="extracta-warning">{error}</p>}
    {loading && <p className="extracta-order" role="status">Buscando lotes...</p>}
    {!loading && !reports.length && !error && <p className="extracta-order">Nenhum lote encontrado para os filtros informados.</p>}
    <div className="table-scroll"><table className="data-table"><thead><tr><th>Criado em</th><th>Documentos</th><th>Estado</th><th /></tr></thead><tbody>
      {!loading && !error && reports.map((report) => <tr key={report.id}><td>{new Date(report.created_at).toLocaleString('pt-BR')}</td><td>{report.documents.map((doc, index) => <div key={doc.id || index}>{doc.filename}<small>{doc.order_numbers?.length ? `Pedidos: ${doc.order_numbers.filter(Boolean).join(', ')} · ` : ''}{statusLabels[doc.status] || doc.status}</small></div>)}</td><td>{report.status === 'completed' ? 'Concluído' : report.status === 'interrupted' ? 'Interrompido' : 'Em processamento'}</td><td><Link className="button button-ghost" to={`/extracta?lote=${report.id}`}>Abrir lote</Link></td></tr>)}
    </tbody></table></div>
    <div className="extracta-order button-row"><button className="button button-secondary" type="button" disabled={loading || filters.offset === 0} onClick={() => setFilters((value) => ({ ...value, offset: Math.max(0, value.offset - 20) }))}>Anteriores</button><button className="button button-secondary" type="button" disabled={loading || !!error || !more} onClick={() => setFilters((value) => ({ ...value, offset: value.offset + 20 }))}>Próximos</button></div>
  </section>
}

const statusLabels = { '': 'Todas as situações', needs_review: 'Aguardando conferência',
  validated: 'Aprovado', exported: 'Exportado', failed: 'Falhou', interrupted: 'Interrompido',
  pending: 'Na fila', processing: 'Processando' }
