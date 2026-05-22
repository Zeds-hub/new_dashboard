/**
 * Google Docs Integration helper
 * Uses standard Google API REST requests with OAuth Access Token
 */

export async function createGoogleDoc(title: string, content: string, token: string): Promise<string> {
  // 1. Create a blank Google Document
  const createResponse = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ title })
  });

  if (!createResponse.ok) {
    const errorData = await createResponse.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to create Google Doc (HTTP ${createResponse.status})`);
  }

  const doc = await createResponse.json();
  const documentId = doc.documentId;

  // 2. Insert the followup content at index 1 (beginning of the document)
  const updateResponse = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      requests: [
        {
          insertText: {
            location: { index: 1 },
            text: content
          }
        }
      ]
    })
  });

  if (!updateResponse.ok) {
    const errorData = await updateResponse.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to write text to Google Doc (HTTP ${updateResponse.status})`);
  }

  return documentId;
}
