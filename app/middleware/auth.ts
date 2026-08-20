export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()
  if (!loggedIn.value) {
    return navigateTo(`/entrar?destino=${encodeURIComponent(to.fullPath)}`)
  }
})
