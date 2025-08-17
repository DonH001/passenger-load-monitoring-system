<template>
  <q-page class="q-pa-md">
    <q-card class="q-mb-md">
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-h5">Passenger Load Monitoring</div>
          <div class="text-subtitle2">Real-Time Dashboard (Mock Data)</div>
        </div>
        <q-badge color="primary" label="Jeepney #001" />
      </q-card-section>
    </q-card>

    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-4">
        <q-card>
          <q-card-section>
            <div class="text-h6">Live Passenger Count</div>
            <q-badge color="positive" label="18 / 20" class="q-mt-sm" />
            <div class="q-mt-sm">
              <q-badge color="red" v-if="isOverloaded" label="Overloaded!" />
            </div>
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-md-8">
        <q-card>
          <q-card-section>
            <div class="text-h6">Live Map</div>
            <div id="map" style="height:200px; width:100%;"></div>
            <div class="q-mt-sm">Current Location: <b>{{ location.lat }}, {{ location.lng }}</b></div>
            <div>Next Stop: <b>{{ nextStop }}</b></div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <q-card class="q-mt-md">
      <q-card-section>
        <div class="text-h6">Historical Logs</div>
        <q-table :rows="logs" :columns="columns" row-key="timestamp" flat dense />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const passengerCount = ref(0);
const maxCapacity = ref(0);
const isOverloaded = ref(false);
const location = ref({ lat: 0, lng: 0 });
const nextStop = ref('');
const logs = ref([]);
const columns = [
  { name: 'timestamp', label: 'Timestamp', field: 'timestamp', align: 'left' },
  { name: 'event', label: 'Event', field: 'event', align: 'left' },
  { name: 'location', label: 'Location', field: 'location', align: 'left' },
];

async function fetchDashboardData() {
  try {
    const res = await fetch('http://localhost:4000/api/dashboard');
    const data = await res.json();
    passengerCount.value = data.passengerCount;
    maxCapacity.value = data.maxCapacity;
    isOverloaded.value = data.isOverloaded;
    location.value = data.location;
    nextStop.value = data.nextStop;
    logs.value = data.logs;
  } catch {
    // fallback to mock data if backend is not running
    passengerCount.value = 18;
    maxCapacity.value = 20;
    isOverloaded.value = true;
    location.value = { lat: 14.5995, lng: 120.9842 };
    nextStop.value = 'Quiapo Church';
    logs.value = [
      { timestamp: '2025-08-16 08:00', event: 'Start Route', location: 'Garage' },
      { timestamp: '2025-08-16 08:15', event: 'Stop Pin', location: 'Quiapo Church' },
      { timestamp: '2025-08-16 08:20', event: 'Passenger Boarded', location: 'Quiapo Church' },
      { timestamp: '2025-08-16 08:30', event: 'Overload Alert', location: 'On Route' },
      { timestamp: '2025-08-16 08:45', event: 'Stop Pin', location: 'Recto Ave' },
    ];
  }
}

onMounted(() => {
  fetchDashboardData();
  setTimeout(() => {
    const map = L.map('map').setView([location.value.lat, location.value.lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    L.marker([location.value.lat, location.value.lng]).addTo(map)
      .bindPopup('Jeepney Location').openPopup();
  }, 500);
});
</script>
