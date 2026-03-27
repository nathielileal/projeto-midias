import { useState, useEffect, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import './App.css';

function App() {
  const [imageFile, setImageFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);

  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);

  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const ffmpegRef = useRef(new FFmpeg());
  const audioRef = useRef(null);

  useEffect(() => {
    if (!ffmpegLoaded) {
      loadFFmpeg();
    }
  }, []);

  const loadFFmpeg = async () => {
    const ffmpeg = ffmpegRef.current;
    const baseURL = window.location.origin;

    try {
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
      });

      setFfmpegLoaded(true);
    } catch (error) {
      console.error("Erro:", error);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
      setDownloadUrl(null);
    }
  };

  const handleAudioChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      setAudioFile(file);
      setAudioPreviewUrl(URL.createObjectURL(file));
      setDownloadUrl(null);
    }
  };

  const startLocalPlayer = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', textAlign: 'center' }}>
      <h1>Conector de Mídias</h1>

      <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>
        <h2>Selecione os arquivos:</h2>
        <div style={{ margin: '10px' }}>
          <label>Imagem: </label>
          <input type="file" accept="image/*" onChange={handleImageChange} />
        </div>
        <div style={{ margin: '10px' }}>
          <label>Áudio: </label>
          <input type="file" accept="audio/*" onChange={handleAudioChange} />
        </div>
      </div>

      {imagePreviewUrl && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>
          <h2>Player Sincronizado</h2>

          <button onClick={startLocalPlayer} disabled={!audioPreviewUrl} style={{ padding: '10px 20px', fontSize: '1.2rem', cursor: 'pointer', marginBottom: '10px' }}>
            ▶ Rodar combo
          </button>

          <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', position: 'relative' }}>
            <img src={imagePreviewUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }} />

            {audioPreviewUrl && (
              <audio ref={audioRef} src={audioPreviewUrl} style={{ display: 'none' }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App
