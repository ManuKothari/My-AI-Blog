/**
 * Gemini embedding settings for the Embeddings demo.
 *
 * `gemini-embedding-001` is the GA model; the experimental
 * `gemini-embedding-exp-03-07` has been retired upstream.
 */
export const EMBEDDING_MODEL_ID = "gemini-embedding-001";

/**
 * Output size requested from the model. The default is 3072; 768 is a
 * supported Matryoshka truncation that keeps server-side PCA cheap.
 */
export const EMBEDDING_DIMENSIONS = 768;

/** Task type that suits comparing posts to each other. */
export const EMBEDDING_TASK_TYPE = "SEMANTIC_SIMILARITY" as const;

/** Safe, user-facing message; never include provider error text. */
export const EMBEDDING_UNAVAILABLE_MESSAGE =
  "The embeddings demo is temporarily unavailable. Please try again later.";
