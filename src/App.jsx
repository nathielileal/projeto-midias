import { useState, useEffect, useRef } from 'react'; // Adicionado useEffect e useRef
import { FFmpeg } from '@ffmpeg/ffmpeg'; // Certifique-se de que a classe FFmpeg está importada
import { fetchFile, toBlobURL } from '@ffmpeg/util'; // Utilitários essenciais
import './App.css';

function App() {
  // Estados para os arquivos originais
  const [imageFile, setImageFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);

  // URLs para exibição no navegador (Player Sincronizado)
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);

  // Estados do FFmpeg e Download
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const ffmpegRef = useRef(new FFmpeg());
  const audioRef = useRef(null);

  // 1. Carregar FFmpeg assim que o componente montar
  useEffect(() => {
    loadFFmpeg();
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
      console.log("FFmpeg carregado com sucesso!");
    } catch (error) {
      alert("Erro ao carregar: ", error);
    }
  };

  // 2. Manipular seleção de arquivos (Gera previews para o player local)
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
      // Reseta download antigo se mudar o arquivo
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

  // 3. Player Sincronizado: Iniciar Reprodução Local
  const startLocalPlayer = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0; // Reinicia o áudio
      audioRef.current.play();
    }
  };

  // 4. Conversão para MP4 e Download
  const convertAndDownload = async () => {
    if (!imageFile || !audioFile) return alert("Selecione imagem e áudio primeiro.");
    if (!ffmpegLoaded) return alert("Aguardando carregamento do motor de vídeo...");

    setIsConverting(true);
    setDownloadUrl(null); // Reseta download anterior

    const ffmpeg = ffmpegRef.current;

    try {
      // Escreve os arquivos na memória virtual do FFmpeg
      console.log("Escrevendo arquivos na memória...");
      await ffmpeg.writeFile('input_img.png', await fetchFile(imageFile));
      await ffmpeg.writeFile('input_audio.mp3', await fetchFile(audioFile));

      console.log("Iniciando conversão FFmpeg...");
      // Comando otimizado para imagens estáticas (tune stillimage, shortest, yuv420p para compatibilidade)
      await ffmpeg.exec([
        '-loop', '1',
        '-i', 'input_img.png',
        '-i', 'input_audio.mp3',
        '-c:v', 'libx264',
        '-tune', 'stillimage',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-pix_fmt', 'yuv420p',
        '-shortest',
        'output.mp4'
      ]);

      console.log("Conversão concluída! Lendo arquivo gerado...");
      const data = await ffmpeg.readFile('output.mp4');

      // Cria o link de download
      const videoBlob = new Blob([data.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(videoBlob);
      setDownloadUrl(url);

      // Limpeza de memória
      await ffmpeg.deleteFile('input_img.png');
      await ffmpeg.deleteFile('input_audio.mp3');
      await ffmpeg.deleteFile('output.mp4');

    } catch (error) {
      console.error("Erro na conversão:", error);
      alert("Ocorreu um erro durante a criação do vídeo.");
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', textAlign: 'center' }}>
      <h1>Gerenciador de Estímulos IC</h1>

      {/* SEÇÃO DE CONFIGURAÇÃO (Inputs) */}
      <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>
        <h2>1. Selecione os Arquivos</h2>
        <div style={{ margin: '10px' }}>
          <label>Imagem: </label>
          <input type="file" accept="image/*" onChange={handleImageChange} />
        </div>
        <div style={{ margin: '10px' }}>
          <label>Áudio: </label>
          <input type="file" accept="audio/*" onChange={handleAudioChange} />
        </div>
      </div>

      {/* SEÇÃO DO PLAYER SINCRONIZADO (Exibição Local) */}
      {imagePreviewUrl && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
          <h2>2. Player Sincronizado (Local)</h2>
          <button
            onClick={startLocalPlayer}
            disabled={!audioPreviewUrl}
            style={{ padding: '10px 20px', fontSize: '1.2rem', cursor: 'pointer', marginBottom: '10px' }}
          >
            ▶ Iniciar Estímulo no Navegador
          </button>

          <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', position: 'relative' }}>
            <img
              src={imagePreviewUrl}
              alt="Preview"
              style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }}
            />
            {audioPreviewUrl && (
              <audio ref={audioRef} src={audioPreviewUrl} style={{ display: 'none' }} />
            )}
          </div>
        </div>
      )}

      {/* SEÇÃO DE EXPORTAÇÃO (FFmpeg) */}
      {ffmpegLoaded && imageFile && audioFile && (
        <div style={{ border: '1px solid #666', padding: '20px', borderRadius: '8px', backgroundColor: '#e0f7fa' }}>
          <h2>3. Exportar como Vídeo Permanente</h2>
          <p style={{ fontSize: '0.9rem' }}>Isso criará um arquivo .mp4 real que você pode salvar para usar em qualquer lugar.</p>

          {isConverting ? (
            <div style={{ color: 'blue', fontWeight: 'bold' }}>
              🔄 Convertendo... Isso pode levar alguns minutos dependendo da duração do áudio.
              (Seu navegador pode parecer lento, é normal)
            </div>
          ) : (
            <>
              <button
                onClick={convertAndDownload}
                style={{ padding: '10px 20px', backgroundColor: '#00796b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Gerar e Baixar Arquivo MP4
              </button>

              {downloadUrl && (
                <div style={{ marginTop: '15px' }}>
                  <span style={{ color: 'green', fontWeight: 'bold' }}>✅ Vídeo Pronto! </span>
                  <a
                    href={downloadUrl}
                    download={`${imageFile.name.split('.')[0]}_estimulo.mp4`}
                    style={{ marginLeft: '10px', fontSize: '1.1rem', fontWeight: 'bold' }}
                  >
                    Clique aqui para Baixar o MP4
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!ffmpegLoaded && (
        <div style={{ color: 'orange' }}>Aguardando o carregamento do motor de vídeo (FFmpeg)...</div>
      )}
    </div>
  );
}

export default App
