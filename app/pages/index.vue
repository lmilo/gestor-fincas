<script setup lang="ts">
definePageMeta({ layout: false })
const { loggedIn } = useUserSession()
await navigateTo(loggedIn.value ? '/paseos' : '/entrar', { replace: true })
</script>

<template>
  <div />
</template>
