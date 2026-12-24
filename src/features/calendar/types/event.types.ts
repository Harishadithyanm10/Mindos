export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventInput {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  color: string;
}
