import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listarPedidos, processarPdf } from '../services/api'
import { usePedido } from './usePedido'

vi.mock('../services/api', () => ({
  listarPedidos: vi.fn(), processarPdf: vi.fn(), getErrorMessage: (err) => err.message,
  aprovarPedido: vi.fn(), atualizarPedido: vi.fn(), exportarExcel: vi.fn(),
}))

afterEach(() => vi.unstubAllGlobals())

describe('usePedido', () => {
  it('não perde um pedido novo se a consulta inicial do histórico terminar depois', async () => {
    let resolveHistory
    listarPedidos.mockReturnValue(new Promise((resolve) => { resolveHistory = resolve }))
    processarPdf.mockResolvedValue([{ id: 'new-order', itens: [{}] }])
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() })
    const { result } = renderHook(() => usePedido())
    await act(() => result.current.processar(new File(['pdf'], 'order.pdf')))
    await act(async () => resolveHistory([{ id: 'old-order', itens: [{}] }]))
    await waitFor(() => expect(result.current.pedidos).toHaveLength(2))
    expect(result.current.pedidos.map((pedido) => pedido.id)).toEqual(['new-order', 'old-order'])
    expect(result.current.pedidosAtivos[0].id).toBe('new-order')
  })
})
