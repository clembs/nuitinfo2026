<script lang="ts">
    let { data } = $props();
</script>

{#if data.invention}
    <div class="main-content">
        <div class="left">
    

            <h1>{data.invention.titre}</h1>
            <p>Année : {data.invention.annee?.annees}</p>
            <p>date de création: {data.invention.dateCreation.getFullYear()}</p>
          

            <hr />

            <p>{data.invention.contenu}</p>
        </div>

        <div class="right">
            {#if data.invention.imageUrl}
                <img
                    src={data.invention.imageUrl}
                    alt="Image illustrant {data.invention.titre}"
                />
            {:else}
                <div class="no-image">
                    Aucune image disponible
                </div>
            {/if}
        </div>
    </div>
{:else}
    <p>Cette invention n'existe pas.</p>
{/if}