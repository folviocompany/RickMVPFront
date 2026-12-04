import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import ExtractaHistory from './ExtractaHistory'

vi.mock('../services/api', () => ({
  default: { get: vi.fn() }, getErrorMessage: (err) => err.message,
}))

const document = (index = 1) => ({
  id: `doc-${index}`,
  batch_id: `batch-${index}`,
  created_at: '2026-11-26T10:00:00Z',
  filename: `loja-${index}.pdf`,
  status: 'validated',
  order_numbers: ['51419'],
  edi_order_numbers: ['2051419'],
  items: 2,
  total_value: '5806.24',
})

describe('ExtractaHistory', () => {
  beforeEach(() => vi.resetAllMocks())

  it('lista cada PDF separadamente e abre diretamente o documento', async () => {
    api.get.mockResolvedValue({ data: [document()] })
    render(<MemoryRouter><ExtractaHistory /></MemoryRouter>)
    expect(await screen.findByText('loja-1.pdf')).toBeInTheDocument()
    expect(screen.getByText('EDI: 2051419')).toBeInTheDocument()
    expect(screen.getByText('R$ 5.806,24')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir documento' })).toHaveAttribute(
      'href', '/extracta?lote=batch-1&documento=doc-1',
    )
  })

  it('combina busca, situação e período e pagina por documento', async () => {
    api.get.mockResolvedValue({ data: Array.from({ length: 21 }, (_, index) => document(index)) })
    render(<MemoryRouter><ExtractaHistory /></MemoryRouter>)
    await screen.findByText('loja-0.pdf')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximos' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Próximos' }))
    await waitFor(() => expect(api.get.mock.lastCall[1].params.offset).toBe(20))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Buscar' })).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Buscar arquivo, pedido ou EDI'), { target: { value: '51419' } })
    fireEvent.change(screen.getByLabelText('Situação'), { target: { value: 'validated' } })
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-11-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-11-30' } })
    api.get.mockResolvedValue({ data: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(api.get.mock.lastCall[1].params).toEqual(expect.objectContaining({
      limit: 21, offset: 0, q: '51419', document_status: 'validated',
      created_from: '2026-11-01', created_to: '2026-11-30',
    })))
    expect(await screen.findByText('Nenhum documento encontrado para os filtros informados.')).toBeInTheDocument()
  })
})
