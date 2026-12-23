import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

// Helper pour gérer le cache local
async function getCache(cacheKey: string) {
  try {
    const cachePath = path.join(process.cwd(), 'cache.json');
    const fileContents = await fs.readFile(cachePath, 'utf8');
    const cache = JSON.parse(fileContents);
    return cache[cacheKey] || null;
  } catch (error) {
    return null; // Fichier introuvable ou invalide
  }
}

async function setCache(cacheKey: string, data: any) {
  try {
    const cachePath = path.join(process.cwd(), 'cache.json');
    let cache: any = {};
    try {
      const fileContents = await fs.readFile(cachePath, 'utf8');
      cache = JSON.parse(fileContents);
    } catch (e) {
      // Fichier inexistant, on le créera
    }
    
    cache[cacheKey] = data;
    await fs.writeFile(cachePath, JSON.stringify(cache, null, 2), 'utf8');
  } catch (error) {
    console.error('Erreur lors de la sauvegarde du cache:', error);
  }
}

export async function POST(req: Request) {
  try {
    const { word, depth } = await req.json();

    if (!word) {
      return NextResponse.json({ error: 'Le mot racine est requis' }, { status: 400 });
    }

    // Vérifier si le résultat est déjà en cache
    const cacheKey = `${word.toLowerCase().trim()}_depth_${depth}`;
    const cachedData = await getCache(cacheKey);
    
    if (cachedData) {
      console.log(`Cache hit pour: ${cacheKey}`);
      return NextResponse.json(cachedData);
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'La clé API DeepSeek est manquante (DEEPSEEK_API_KEY)' }, { status: 500 });
    }

    // On réduit très légèrement les exigences de noeuds max à la profondeur 3 pour éviter que l'IA 
    // ne dépasse la limite de temps ou de "tokens" (ce qui coupe le JSON et crée une erreur).
    const depthInstruction = depth === 1 
      ? "Profondeur 1 : Trouve uniquement les dépendances DIRECTES du mot racine." 
      : depth === 2 
      ? "Profondeur 2 : Trouve d'abord les dépendances directes du mot racine. ENSUITE, pour CHACUNE de ces dépendances, trouve au moins 2 à 3 de leurs propres dépendances (les 'enfants des enfants')." 
      : "Profondeur 3 : Va jusqu'à 3 niveaux de dépendances. Chaque élément doit avoir ses propres sous-branches (au moins 2-3 sous-items) jusqu'au niveau 3.";

    const maxNodes = depth === 1 ? 15 : depth === 2 ? 30 : 45;

    const prompt = `Tu es un expert dans l'analyse d'interdépendances conceptuelles.
Je veux que tu construises un graphe d'interdépendances interactif pour le concept : "${word}".
${depthInstruction}

Retourne le résultat STRICTEMENT comme un objet JSON avec deux tableaux : "nodes" (noeuds) et "links" (liens).

Les noeuds représentent les concepts.
Les liens représentent l'interdépendance entre deux noeuds.

Format des noeuds : [{"id": "NomDuConcept", "label": "Nom du Concept", "layer": 1}]
Le champ "layer" est un entier indiquant la couche : 1 pour le mot racine, 2 pour ses enfants directs, 3 pour les petits-enfants, etc.

Format des liens : [{"source": "IDConceptSource", "target": "IDConceptCible", "explanation": "Une courte explication de POURQUOI ils sont interdépendants.", "score": 8}]
Le champ "score" pour les liens doit être un entier de 1 à 10 représentant la force de l'interdépendance.

Règles :
1. Le mot racine doit être inclus comme noeud avec "layer": 1.
2. Respecte scrupuleusement la profondeur demandée (${depth}). Assure-toi que CHAQUE item génère plusieurs sous-items (sous-branches) pour vraiment explorer l'arborescence.
3. TRÈS IMPORTANT : Ne fais pas qu'un simple arbre ! Cherche et ajoute TOUTES les interconnexions possibles entre TOUS les noeuds que tu as générés. Si deux noeuds enfants sont liés entre eux, crée un lien entre eux. Le graphe doit être un véritable réseau interconnecté.
4. N'hésite pas à avoir beaucoup de noeuds (jusqu'à ${maxNodes}) et beaucoup de liens (cross-links) entre ces noeuds pour que l'on puisse bien percevoir les interconnexions.
5. L'explication doit être en Français.
6. Retourne UNIQUEMENT du JSON valide, sans markdown.`;

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: 'You are a JSON-generating assistant.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
        max_tokens: 4000 // Augmenté pour éviter de couper la réponse en plein milieu
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('DeepSeek API Error:', errorData);
      return NextResponse.json({ error: 'Erreur lors de l\'appel à l\'API DeepSeek' }, { status: 500 });
    }

    const data = await response.json();
    let content = data.choices[0].message.content.trim();
    
    if (content.startsWith('```json')) {
      content = content.replace(/^```json\n/, '').replace(/\n```$/, '');
    } else if (content.startsWith('```')) {
      content = content.replace(/^```\n/, '').replace(/\n```$/, '');
    }

    const parsedData = JSON.parse(content);

    // Sauvegarde dans le cache
    await setCache(cacheKey, parsedData);

    return NextResponse.json(parsedData);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Erreur Interne du Serveur (vérifiez si DeepSeek a coupé la réponse car elle était trop longue)' }, { status: 500 });
  }
}
