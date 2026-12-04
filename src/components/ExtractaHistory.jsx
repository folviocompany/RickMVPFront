import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../services/api'
import { formatarMoeda } from '../utils/money'

const PAGE_SIZE = 20

export default function ExtractaHistory({ refreshKey = '' }) {
  const [documents, setDocuments] = useState([])
  const [filters, setFilters] = useState({ q: '', status: '', from: '', to: '', offset: 0 })
  const [form, setForm] = useState({ q: '', status: '', from: '', to: '' })
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    api.get('/api/extracta/documentos', {
      params: {
        limit: PAGE_SIZE + 1,
        offset: filters.offset,
        q: filters.q || undefined,
        document_status: filters.status || undefined,
        created_from: filters.from || undefined,
        created_to: filters.to || undefined,
      },
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setDocuments(data.slice(0, PAGE_SIZE))
          setMore(data.length > PAGE_SIZE)
          setError('')
        }
      })
      .catch((err) => { if (!controller.signal.aborted) setError(getErrorMessage(err)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filters, refreshKey])

  const submit = (event) => {
    event.preventDefault()
    setFilters({ ...form, q: form.q.trim(), offset: 0 })
  }
  const clear = () => {
    const empty = { q: '', status: '', from: '', to: '' }
    setForm(empty)
    setFilters({ ...empty, offset: 0 })
  }

  return <section className="content-card">
    <div className="section-heading"><div><span className="eyebrow">Histórico persistente</span><h2>Documentos processados</h2><p>Cada registro representa um PDF e abre diretamente sua conferência.</p></div></div>
    <form className="extracta-filters" onSubmit={submit}>
      <label className="field"><span>Buscar arquivo, pedido ou EDI</span><input maxLength={120} value={form.q} onChange={(event) => setForm((value) => ({ ...value, q: event.target.value }))} /></label>
      <label className="field"><span>Situação</span><select value={form.status} onChange={(event) => setForm((value) => ({ ...value, status: event.target.value }))}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="field history-date"><span>De</span><input type="date" value={form.from} max={form.to || undefined} onChange={(event) => setForm((value) => ({ ...value, from: event.target.value }))} /></label>
      <label className="field history-date"><span>Até</span><input type="date" value={form.to} min={form.from || undefined} onChange={(event) => setForm((value) => ({ ...value, to: event.target.value }))} /></label>
      <button className="button button-primary" type="submit" disabled={loading}>Buscar</button>
      <button className="button button-secondary" type="button" disabled={loading} onClick={clear}>Limpar filtros</button>
    </form>
    {error && <p role="alert" className="extracta-warning">{error}</p>}
    {loading && <p className="extracta-order" role="status">Buscando documentos...</p>}
    {!loading && !documents.length && !error && <p className="extracta-order">Nenhum documento encontrado para os filtros informados.</p>}
    <div className="table-scroll"><table className="data-table history-table"><thead><tr><th>Processado em</th><th>Documento</th><th>Pedidos</th><th>Itens</th><th>Valor</th><th>Situação</th><th /></tr></thead><tbody>
      {!loading && !error && documents.map((document) => <tr key={document.id}>
        <td>{new Date(document.created_at).toLocaleString('pt-BR')}</td>
        <td><strong>{document.filename}</strong><small>Lote {document.batch_id.slice(0, 8)}</small></td>
        <td>{document.order_numbers?.length ? document.order_numbers.join(', ') : 'Não identificado'}{document.edi_order_numbers?.length ? <small>EDI: {document.edi_order_numbers.join(', ')}</small> : null}</td>
        <td className="numeric">{document.items}</td>
        <td className="numeric">{document.total_value == null ? 'Não identificado' : formatarMoeda(document.total_value)}</td>
        <td>{statusLabels[document.status] || document.status}</td>
        <td><Link className="button button-ghost" to={`/extracta?lote=${document.batch_id}&documento=${document.id}`}>Abrir documento</Link></td>
      </tr>)}
    </tbody></table></div>
    <div className="extracta-order button-row"><button className="button button-secondary" type="button" disabled={loading || filters.offset === 0} onClick={() => setFilters((value) => ({ ...value, offset: Math.max(0, value.offset - PAGE_SIZE) }))}>Anteriores</button><button className="button button-secondary" type="button" disabled={loading || !!error || !more} onClick={() => setFilters((value) => ({ ...value, offset: value.offset + PAGE_SIZE }))}>Próximos</button></div>
  </section>
}

const statusLabels = { '': 'Todas as situações', needs_review: 'Aguardando conferência',
  validated: 'Aprovado', exported: 'Exportado', failed: 'Falhou', interrupted: 'Interrompido',
  pending: 'Na fila', processing: 'Processando' }
