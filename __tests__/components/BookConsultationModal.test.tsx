import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BookConsultationModal } from '@/components/telemedicine/BookConsultationModal';

// Mock the dependencies
vi.mock('@/app/actions/telemedicine', () => ({
  bookVirtualAppointment: vi.fn().mockResolvedValue({ id: 'test-appt', meeting_link: '/test' })
}));

vi.mock('@/app/actions/doctors', () => ({
  getGlobalDoctors: vi.fn().mockResolvedValue([]),
  getDoctors: vi.fn().mockResolvedValue([
    { id: '1', name: 'Dr. Smith', specialization: 'Cardiology' }
  ])
}));

vi.mock('@/app/actions/patientProfiles', () => ({
  getFamilyMembers: vi.fn().mockResolvedValue({
    success: true,
    members: [{ id: 'prof-1', name: 'John Doe', relation: 'Self' }]
  })
}));

describe('BookConsultationModal', () => {
  it('renders the modal and closes on cancel', async () => {
    const onCloseMock = vi.fn();
    const onSuccessMock = vi.fn();

    render(<BookConsultationModal onClose={onCloseMock} onSuccess={onSuccessMock} />);

    // Wait for the modal content to appear
    expect(screen.getByText(/Book Virtual Consultation/i)).toBeInTheDocument();

    // Click the Cancel button
    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelButton);

    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });
});
