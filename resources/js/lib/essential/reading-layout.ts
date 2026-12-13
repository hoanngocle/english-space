export function readingBlocks(text: string): string[][] {
    return text.split(/\n\s*\n/).map((section) => {
        const blocks: string[] = [];
        let prose = '';
        let signature = false;
        for (const line of section.split('\n').map((line) => line.trim())) {
            const signoff =
                /^(?:Sincerely|Yours(?: truly| sincerely)?|Best(?: regards| wishes)?|Regards|Thank you),?$/i.test(line);
            const field = /^(?:[☐☒•]|(?:To|From|Date|Subject|Subj|Re|Cc):)|:$/.test(line);
            const greeting = /^(?:Dear\b.*|[A-Z][a-z]+),$/.test(line);
            const heading = /^(?:[A-Z][a-zA-Z’'-]*(?: (?:[A-Z][a-zA-Z’'-]*|for|and|of|the|in|to|a|an|with))*)$/.test(
                line,
            );
            // Once prose begins, a short scan line is still part of the same paragraph.
            // Only recognizable document boundaries interrupt it.
            if (
                !signature &&
                !signoff &&
                !field &&
                !greeting &&
                !heading &&
                (prose || line.length >= 45 || (line.split(/\s+/).length >= 4 && /[.!?]$/.test(line)))
            ) {
                prose = prose ? `${prose} ${line}` : line;
            } else {
                if (prose) blocks.push(prose);
                prose = '';
                blocks.push(line);
            }
            if (signoff) signature = true;
        }
        if (prose) blocks.push(prose);
        return blocks;
    });
}
