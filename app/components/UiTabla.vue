<template>
  <!-- Scroll horizontal dentro del contenedor: convertir una comparativa en
       tarjetas destruye justamente lo que se venia a hacer, comparar -->
  <!-- `overflow-x` recorta la tabla al radio de la ficha que la contiene:
       sin esto la primera fila del encabezado sobresale por las esquinas
       curvas y la pieza se ve rota por arriba. -->
  <div class="overflow-x-auto rounded-(--radius-lg)">
    <table class="w-full border-collapse text-sm">
      <slot />
    </table>
  </div>
</template>
