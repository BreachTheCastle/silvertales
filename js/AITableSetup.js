import{aW as S,r as c,j as e,B as m,o as b,a2 as T,a5 as I,b as O}from"./main.js";function L({table:t,featureName:w,onUpdate:x}){const{guardedCall:C}=S(),[d,r]=c.useState(!1),[o,i]=c.useState(""),[p,h]=c.useState(!1),N=async()=>{if(o.trim()){h(!0);try{const R=(t.columns||[]).map(u=>u.name).filter(Boolean).length>0,v=t.levelCount===20,j=`You are building a Spell/Ability progression table for a tabletop RPG class feature.

Feature name: "${w||"Class Feature"}"
Table name: "${t.table_name||"Table"}"

User's description or pasted data:
${o}

CRITICAL INSTRUCTIONS FOR PARSING:
1. If the user pasted tab-separated or space-separated data, the first recognizable text line usually contains the column headers. Identify every distinct header.
2. Create EXACTLY those columns. DO NOT merge columns together (e.g. if you see 'Blast Dice' and 'Augments Known', make them two distinct columns). DO NOT skip columns.
3. Map each row's values to the corresponding column exactly as provided.
4. ${v?"Make sure there are EXACTLY 20 rows. Pad with empty strings if the user's data doesn't have 20 rows.":"Create as many rows as the data provides."}
5. NEVER abbreviate anything. Use full names for every cell value.
6. Fill every row with actual content — no empty cells unless the feature genuinely doesn't apply at that level.
7. DO NOT BE LAZY. DO NOT USE "—" OR ELLIPSES "..." TO SKIP ROWS. You MUST output all rows completely. If a value is genuinely a dash in the source data, that is fine, but do not use it as a shortcut for missing data.

Return a JSON object with EXACTLY this structure:
{
  "rowCount": number,
  "columns": [
    {
      "name": "Column 1 Name",
      "values": ["Row 1 Val", "Row 2 Val", ...]
    }
  ]
}`,s=await C(()=>O.integrations.Core.InvokeLLM({prompt:j,model:"gpt_5",response_json_schema:{type:"object",properties:{columns:{type:"array",items:{type:"object",properties:{name:{type:"string"},values:{type:"array",items:{type:"string"}}}}},rowCount:{type:"number"}}}}));if(s&&s.columns&&s.columns.length>0){const u=s.rowCount||Math.max(...s.columns.map(a=>(a.values||[]).length),1),l=v?20:u;x({...t,rowCount:l,...t.levelCount!==void 0?{levelCount:l}:{},columns:s.columns.map((a,g)=>{var y,f;return{id:((f=(y=t.columns)==null?void 0:y[g])==null?void 0:f.id)||`col_${Date.now()}_${g}`,name:a.name||"",values:(a.values||[]).slice(0,l).concat(Array(Math.max(0,l-(a.values||[]).length)).fill(""))}})}),r(!1),i("")}}catch(n){__alert("AI generation failed: "+n.message)}finally{h(!1)}}};return e.jsxs("div",{children:[e.jsxs(m,{type:"button",size:"sm",variant:"ghost",className:"h-7 px-2 text-violet-600 hover:text-violet-800 hover:bg-violet-100",onClick:()=>r(!d),children:[e.jsx(b,{className:"w-3 h-3 mr-1"}),"AI Setup"]}),d&&e.jsxs("div",{className:"mt-2 p-3 bg-violet-50 border border-violet-300 rounded-lg space-y-2",children:[e.jsx("p",{className:"text-xs font-semibold text-violet-800",children:"Describe the table. AI will set up columns and fill all rows — using full names, no abbreviations."}),e.jsx(T,{value:o,onChange:n=>i(n.target.value),placeholder:"e.g., Spell slot table for a Wizard, levels 1–20. Columns: Level, 1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th. Fill each level's slots correctly per standard D&D progression.",rows:3,className:"text-sm",autoFocus:!0}),e.jsxs("div",{className:"flex gap-2 justify-end",children:[e.jsx(m,{type:"button",variant:"outline",size:"sm",onClick:()=>{r(!1),i("")},children:"Cancel"}),e.jsx(m,{type:"button",size:"sm",onClick:N,disabled:p||!o.trim(),className:"bg-violet-600 hover:bg-violet-700 text-white",children:p?e.jsxs(e.Fragment,{children:[e.jsx(I,{className:"w-3 h-3 mr-1 animate-spin"}),"Generating..."]}):e.jsxs(e.Fragment,{children:[e.jsx(b,{className:"w-3 h-3 mr-1"}),"Generate"]})})]})]})]})}export{L as A};
