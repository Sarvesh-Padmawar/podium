export function isCloudinaryPublicIdOwnedByUser(publicId, userId) {
  const userFolderPrefix = `podium/${userId}/`;
  const generatedId = publicId.slice(userFolderPrefix.length);
  const isGeneratedId = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i
    .test(generatedId);

  return publicId.startsWith(userFolderPrefix) && isGeneratedId;
}
