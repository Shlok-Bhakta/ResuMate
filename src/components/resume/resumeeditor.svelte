<script lang="ts">
    import "./editor.css";
    import { Carta, MarkdownEditor} from "carta-md";
    import { jsPDF } from "jspdf";
    import { resumeMd, resumeHtml, score, jobDescription, keywords, saveCurrentProject, header, editorShortcuts, tableify, saveState} from "$utils";
    let carta = new Carta({
            sanitizer: false,
            theme: "catppuccin-mocha", 

            extensions: [
                editorShortcuts
            ]
    });
    $inspect(carta);
    
    let scoreTimeout: ReturnType<typeof setTimeout> | null = null;
    let saveTimeout: ReturnType<typeof setTimeout> | null = null;
    
    function updateSaveState() {
        $saveState = 0; // Pending state
    }

    // Optimize effect with proper dependencies and longer debounce for expensive operations
    $effect(() => {
        // Track only the specific dependencies we need
        $resumeMd;
        $header;
        
        // Update HTML immediately for editor preview
        $resumeHtml = carta.render($header + tableify($resumeMd));
        updateSaveState();
    });

    // Separate effect for expensive scoring operations with longer debounce
    $effect(() => {
        $jobDescription;
        $resumeMd;
        
        if (scoreTimeout !== null) {
            clearTimeout(scoreTimeout);
        }
        // Increased timeout for better performance - only score when user stops typing
        scoreTimeout = setTimeout(() => {
            score();
        }, 1500);
    });

    // Separate effect for saving with optimized timing
    $effect(() => {
        $resumeMd;
        $jobDescription;
        
        if (saveTimeout !== null) {
            clearTimeout(saveTimeout);
        }
        // Save less frequently to reduce IndexedDB writes
        saveTimeout = setTimeout(() => {
            saveCurrentProject();
        }, 3000);
    });
    $inspect($resumeHtml);
   
</script>
<div class="w-full h-full">    
    <MarkdownEditor {carta} bind:value={$resumeMd} mode="tabs" theme="main" />
</div>
<style>
	:global(.carta-font-code) {
		font-family: "CaskaydiaCoveNF", "CaskaydiaCoveMono", monospace;
		font-size: 0.875rem; /* Much smaller, readable size */
		line-height: 1.25rem; /* Better line spacing */
		letter-spacing: -0.025em; /* Optimized for nerd font */
		font-feature-settings: "liga" 1, "calt" 1; /* Enable ligatures */
	}
</style>
