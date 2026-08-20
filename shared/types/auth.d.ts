/**
 * Forma del usuario que guarda nuxt-auth-utils en la cookie de sesion.
 * Sin esto, `user.email` no existe para TypeScript.
 */
declare module '#auth-utils' {
  interface User {
    id: number
    nombre: string
    email: string
  }
}

export {}
