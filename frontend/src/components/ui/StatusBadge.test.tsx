import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
  it('renders semantic labels cleanly without tiny unreadable text', () => {
    const { rerender } = render(<StatusBadge status="PASS" />);
    expect(screen.getByText('PASS')).toBeInTheDocument();

    rerender(<StatusBadge status="HEURISTIC" />);
    expect(screen.getByText('HEURISTIC')).toBeInTheDocument();

    rerender(<StatusBadge status="ON_HOLD" />);
    expect(screen.getByText('ON HOLD')).toBeInTheDocument();

    rerender(<StatusBadge status="MOCK" />);
    expect(screen.getByText('SIMULATED')).toBeInTheDocument();
  });
});
