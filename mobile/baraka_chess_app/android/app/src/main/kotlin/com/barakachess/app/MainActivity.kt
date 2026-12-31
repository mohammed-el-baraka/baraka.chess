package com.barakachess.app

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

class MainActivity : FlutterActivity() {
    private val channelName = "com.barakachess.app/audio"

    // Bounded queue with DiscardOldestPolicy ensures rapid ply scrubbing never
    // queues dozens of audio threads on low-end Android CPUs.
    private val audioExecutor = ThreadPoolExecutor(
        1,
        1,
        30L,
        TimeUnit.SECONDS,
        ArrayBlockingQueue(2),
        ThreadPoolExecutor.DiscardOldestPolicy()
    )

    // Pre-cache synthesized 16-bit PCM waveforms (~35 KB total) so playing any
    // move sound takes zero math/allocation overhead during gameplay.
    private val pcmCache = ConcurrentHashMap<String, ShortArray>()

    private val audioAttrs: AudioAttributes by lazy {
        AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_GAME)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
    }

    private val audioFormat: AudioFormat by lazy {
        AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(SAMPLE_RATE)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build()
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                if (call.method == "playSound") {
                    val effect = call.argument<String>("effect") ?: "move"
                    audioExecutor.execute { playCachedEffect(effect) }
                    result.success(null)
                } else {
                    result.notImplemented()
                }
            }
    }

    private fun getOrCreateSamples(effect: String): ShortArray {
        return pcmCache.getOrPut(effect) {
            when (effect) {
                "setup" -> synthTone(SAMPLE_RATE, 190.0, 0.06, 0.35, dropRatio = 0.5)
                "move" -> synthTone(SAMPLE_RATE, 220.0, 0.065, 0.42, dropRatio = 0.48)
                "capture" -> concat(
                    synthTone(SAMPLE_RATE, 275.0, 0.055, 0.48, dropRatio = 0.45),
                    synthTone(SAMPLE_RATE, 150.0, 0.05, 0.35, dropRatio = 0.55)
                )
                "check" -> synthChord(SAMPLE_RATE, doubleArrayOf(240.0, 660.0, 880.0), 0.14, 0.32)
                "promote" -> concat(
                    synthTone(SAMPLE_RATE, 523.25, 0.08, 0.32, dropRatio = 1.0),
                    synthTone(SAMPLE_RATE, 783.99, 0.14, 0.36, dropRatio = 1.0)
                )
                "solved" -> concat(
                    synthTone(SAMPLE_RATE, 523.25, 0.08, 0.30, dropRatio = 1.0),
                    synthTone(SAMPLE_RATE, 659.25, 0.08, 0.30, dropRatio = 1.0),
                    synthTone(SAMPLE_RATE, 783.99, 0.10, 0.34, dropRatio = 1.0),
                    synthTone(SAMPLE_RATE, 1046.5, 0.18, 0.28, dropRatio = 1.0)
                )
                "error" -> concat(
                    synthTone(SAMPLE_RATE, 175.0, 0.08, 0.36, dropRatio = 0.85),
                    synthTone(SAMPLE_RATE, 138.0, 0.12, 0.38, dropRatio = 0.8)
                )
                else -> synthTone(SAMPLE_RATE, 215.0, 0.06, 0.35, dropRatio = 0.5)
            }
        }
    }

    private fun playCachedEffect(effect: String) {
        val samples = getOrCreateSamples(effect)
        try {
            val bufferBytes = samples.size * 2
            val track = AudioTrack.Builder()
                .setAudioAttributes(audioAttrs)
                .setAudioFormat(audioFormat)
                .setBufferSizeInBytes(bufferBytes)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .build()

            track.write(samples, 0, samples.size)
            track.play()
            Thread.sleep(((samples.size.toDouble() / SAMPLE_RATE) * 1000).toLong() + 24)
            track.stop()
            track.release()
        } catch (_: Exception) {
            // Silently ignore audio device unavailability
        }
    }

    private fun synthTone(
        sampleRate: Int,
        freq: Double,
        durationSec: Double,
        amplitude: Double,
        dropRatio: Double
    ): ShortArray {
        val count = (sampleRate * durationSec).toInt().coerceAtLeast(1)
        val out = ShortArray(count)
        var phase = 0.0
        for (i in 0 until count) {
            val t = i.toDouble() / count
            val f = freq * (1.0 - (1.0 - dropRatio) * t)
            phase += 2.0 * PI * f / sampleRate
            val env = exp(-5.2 * t) * (if (t < 0.05) t / 0.05 else 1.0)
            val v = sin(phase) * env * amplitude
            out[i] = (v * Short.MAX_VALUE).toInt()
                .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                .toShort()
        }
        return out
    }

    private fun synthChord(
        sampleRate: Int,
        freqs: DoubleArray,
        durationSec: Double,
        amplitude: Double
    ): ShortArray {
        val count = (sampleRate * durationSec).toInt().coerceAtLeast(1)
        val out = ShortArray(count)
        val scale = amplitude / freqs.size
        for (i in 0 until count) {
            val t = i.toDouble() / count
            val env = exp(-4.8 * t) * (if (t < 0.04) t / 0.04 else 1.0)
            var sum = 0.0
            for (f in freqs) {
                sum += sin(2.0 * PI * f * i / sampleRate)
            }
            val v = sum * scale * env
            out[i] = (v * Short.MAX_VALUE).toInt()
                .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                .toShort()
        }
        return out
    }

    private fun concat(vararg chunks: ShortArray): ShortArray {
        val total = chunks.sumOf { it.size }
        val result = ShortArray(total)
        var offset = 0
        for (c in chunks) {
            System.arraycopy(c, 0, result, offset, c.size)
            offset += c.size
        }
        return result
    }

    override fun onDestroy() {
        audioExecutor.shutdownNow()
        super.onDestroy()
    }

    companion object {
        private const val SAMPLE_RATE = 22050
    }
}
