<template>
  <!-- Scroll horizontal dentro del contenedor: convertir una comparativa en
       tarjetas destruye justamente lo que se venia a hacer, comparar -->
  <div class="overflow-x-auto">
    <table class="w-full border-collapse text-sm">
      <slot />
    </table>
  </div>
</template>
