<script setup lang="ts">
const faviconSvg =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%234F0A31'/%3E%3Cstop offset='100%25' stop-color='%237A0B80'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='18' fill='url(%23bg)'/%3E%3Cg transform='translate(8 8) scale(0.75)'%3E%3Cellipse cx='32' cy='18' rx='11' ry='15' fill='%23BD60BE'/%3E%3Cellipse cx='18' cy='40' rx='10' ry='13' transform='rotate(-34 18 40)' fill='%23BD60BE'/%3E%3Cellipse cx='46' cy='40' rx='10' ry='13' transform='rotate(34 46 40)' fill='%23BD60BE'/%3E%3Cellipse cx='18' cy='27' rx='15' ry='11' transform='rotate(-16 18 27)' fill='%23E4BAE0'/%3E%3Cellipse cx='46' cy='27' rx='15' ry='11' transform='rotate(16 46 27)' fill='%23E4BAE0'/%3E%3Cpath d='M32 25C36.5 25 40 28.5 40 33C40 38.5 35.8 44 32 48C28.2 44 24 38.5 24 33C24 28.5 27.5 25 32 25Z' fill='%234F0A31'/%3E%3Cellipse cx='32' cy='31' rx='4.2' ry='3.2' fill='%237A0B80'/%3E%3Ccircle cx='32' cy='30.5' r='1.8' fill='%23F3F2EC'/%3E%3C/g%3E%3C/svg%3E"

useHead({
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: faviconSvg },
    { rel: 'shortcut icon', type: 'image/svg+xml', href: faviconSvg }
  ]
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
