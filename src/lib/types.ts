export interface Station {
  diva: string;
  name: string;
  lat: number;
  lon: number;
  lines: string[];
  rbls: number[];
}

export type DepartureStatus = 'pünktlich' | 'früh' | 'spät' | 'keine Echtzeit';

export interface Departure {
  id: string;
  line: string;
  towards: string;
  platform: string | null;
  plannedAt: string | null;
  realAt: string | null;
  countdown: number | null;
  delaySec: number | null;
  status: DepartureStatus;
  onStop: boolean;
}

export interface Message {
  title: string;
  text: string;
}

export interface DeparturesResponse {
  station: Station;
  departures: Departure[];
  messages: Message[];
  updatedAt: string;
}

export interface WlDepartureTime {
  timePlanned?: string | null;
  timeReal?: string | null;
  countdown?: number | null;
  onStop?: boolean;
}

export interface WlVehicle {
  name?: string;
  towards?: string;
  platform?: string;
  type?: string;
  realtimeSupported?: boolean;
  onStop?: boolean;
}

export interface WlDeparture {
  departureTime?: WlDepartureTime;
  vehicle?: WlVehicle;
}

export interface WlLine {
  name?: string;
  towards?: string;
  platform?: string;
  type?: string;
  realtimeSupported?: boolean;
  departures?: { departure?: WlDeparture[] };
}

export interface WlMonitor {
  lines?: WlLine[];
}

export interface WlTrafficInfo {
  title?: string;
  description?: string;
  relatedLines?: string[];
  relatedStops?: number[];
}

export interface WlData {
  monitors?: WlMonitor[];
  trafficInfos?: WlTrafficInfo[] | { trafficInfo?: WlTrafficInfo[] };
}

export interface WlResponse {
  data?: WlData;
  message?: { value?: string };
}
