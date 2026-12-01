import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import ExtractaHistory from './ExtractaHistory'

vi.mock('../services/api', () => ({
  default: { get: vi.fn() }, getErrorMessage: (err) => err.message,
}))

describe('ExtractaHistory', () => {
  beforeEach(() => vi.resetAllMocks())
  it('recupera lotes persistidos e mantém um endereço próprio para reabertura', async () => {
    api.get.mockResolvedValue({ data: [{ id: 'persisted-id', created_at: '2026-11-26T10:00:00Z',
      status: 'completed', documents: [{ filename: 'loja.pdf', status: 'validated' }],
    }] })
    render(<MemoryRouter><ExtractaHistory /></MemoryRouter>)
    expect(await screen.findByText('loja.pdf')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir lote' })).toHaveAttribute('href', '/extracta?lote=persisted-id')
  })

  it('combina busca e situação, reiniciando a paginação', async () => {
    const page = Array.from({ length: 20 }, (_, i) => ({ id: `batch-${i}`,
      created_at: '2026-11-26T10:00:00Z', status: 'completed',
      documents: [{ filename: `arquivo-${i}.pdf`, status: 'validated', order_numbers: ['51419'] }],
    }))
    api.get.mockResolvedValue({ data: page })
    render(<MemoryRouter><ExtractaHistory /></MemoryRouter>)
    await screen.findByText('arquivo-0.pdf')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximos' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Próximos' }))
    await waitFor(() => expect(api.get.mock.lastCall[1].params.offset).toBe(20))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Buscar' })).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Buscar arquivo, pedido ou EDI'), { target: { value: '51419' } })
    fireEvent.change(screen.getByLabelText('Situação do documento'), { target: { value: 'validated' } })
    api.get.mockResolvedValue({ data: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(api.get.mock.lastCall[1].params).toEqual({
      limit: 20, offset: 0, q: '51419', document_status: 'validated',
    }))
    expect(await screen.findByText('Nenhum lote encontrado para os filtros informados.')).toBeInTheDocument()
  })
})
