import { CloudinaryService } from './cloudinary.service';
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiErrorResponse, UploadApiResponse } from 'cloudinary';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
    },
  },
}));

type UploadCallback = (
  error: UploadApiErrorResponse | undefined,
  result: UploadApiResponse | undefined,
) => void;

describe('CloudinaryService', () => {
  let service: CloudinaryService;
  let mockUploadStream: jest.Mock<
    { end: jest.Mock },
    [options: unknown, callback: UploadCallback]
  >;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUploadStream = cloudinary.uploader
      .upload_stream as unknown as typeof mockUploadStream;
    service = new CloudinaryService();
  });

  it('configura el SDK con las credenciales de entorno', () => {
    expect(cloudinary.config).toHaveBeenCalledWith({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  });

  it('sube el buffer del archivo y devuelve la URL segura del resultado', async () => {
    const streamEnd = jest.fn();
    mockUploadStream.mockImplementation((options, callback) => {
      callback(undefined, {
        secure_url:
          'https://res.cloudinary.com/demo/image/upload/evidencia.jpg',
      } as UploadApiResponse);
      return { end: streamEnd };
    });

    const file = {
      buffer: Buffer.from('contenido-de-prueba'),
    } as Express.Multer.File;

    const url = await service.uploadImage(file);

    expect(mockUploadStream).toHaveBeenCalledWith(
      { folder: 'clanes/donaciones' },
      expect.any(Function),
    );
    expect(streamEnd).toHaveBeenCalledWith(file.buffer);
    expect(url).toBe(
      'https://res.cloudinary.com/demo/image/upload/evidencia.jpg',
    );
  });

  it('sube a la carpeta indicada cuando se pasa un parámetro folder', async () => {
    const streamEnd = jest.fn();
    mockUploadStream.mockImplementation((options, callback) => {
      callback(undefined, {
        secure_url: 'https://res.cloudinary.com/demo/image/upload/diseno.jpg',
      } as UploadApiResponse);
      return { end: streamEnd };
    });

    const file = { buffer: Buffer.from('x') } as Express.Multer.File;

    await service.uploadImage(file, 'clanes/disenos');

    expect(mockUploadStream).toHaveBeenCalledWith(
      { folder: 'clanes/disenos' },
      expect.any(Function),
    );
  });

  it('rechaza la promesa si Cloudinary devuelve un error', async () => {
    mockUploadStream.mockImplementation((options, callback) => {
      callback(
        { message: 'upload failed' } as UploadApiErrorResponse,
        undefined,
      );
      return { end: jest.fn() };
    });

    const file = { buffer: Buffer.from('x') } as Express.Multer.File;

    await expect(service.uploadImage(file)).rejects.toThrow('upload failed');
  });

  it('rechaza la promesa si Cloudinary no devuelve error ni resultado', async () => {
    mockUploadStream.mockImplementation((options, callback) => {
      callback(undefined, undefined);
      return { end: jest.fn() };
    });

    const file = { buffer: Buffer.from('x') } as Express.Multer.File;

    await expect(service.uploadImage(file)).rejects.toThrow(
      'Cloudinary no devolvió resultado.',
    );
  });
});
