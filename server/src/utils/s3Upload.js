import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'crypto';
import path from 'path';

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

/**
 * Upload a file buffer to S3 and return its public URL.
 * @param {Buffer} fileBuffer - The file contents
 * @param {string} originalName - Original filename (for extension)
 * @param {string} mimetype - MIME type of the file
 * @param {string} folder - S3 folder / prefix (e.g., 'receipts')
 * @returns {Promise<string>} The public URL of the uploaded file
 */
export const uploadToS3 = async (fileBuffer, originalName, mimetype, folder = 'receipts') => {
  const ext = path.extname(originalName).toLowerCase();
  const uniqueName = `${folder}/${crypto.randomUUID()}${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: uniqueName,
    Body: fileBuffer,
    ContentType: mimetype,
  });

  await s3Client.send(command);

  // Construct the public URL
  const fileUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${uniqueName}`;
  return fileUrl;
};

/**
 * Delete a file from S3 by its URL.
 * @param {string} fileUrl - The full S3 URL of the file
 */
export const deleteFromS3 = async (fileUrl) => {
  if (!fileUrl) return;

  try {
    // Extract the key from the URL
    const url = new URL(fileUrl);
    const key = url.pathname.startsWith('/') ? url.pathname.slice(1) : url.pathname;

    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    await s3Client.send(command);
  } catch (error) {
    console.error('S3 delete error:', error.message);
  }
};
