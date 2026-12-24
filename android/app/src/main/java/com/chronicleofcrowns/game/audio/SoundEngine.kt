package com.chronicleofcrowns.game.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

class SoundEngine {
    private val scope = CoroutineScope(Dispatchers.Default)
    private var muted = false
    private var backgroundPaused = false

    private val sampleRate = 16000
    private val bufferCache = ConcurrentHashMap<String, ShortArray>()
    private val activeTracks = AtomicInteger(0)

    fun setMuted(value: Boolean) {
        muted = value
    }

    fun setBackgroundPaused(paused: Boolean) {
        backgroundPaused = paused
    }

    fun playTap() = playTone("sfx_tap", 420.0, 45, 0.10)
    fun playGold() = playChord("sfx_gold", listOf(880.0, 1174.66), 140, 0.12)
    fun playSeal() = playChord("sfx_seal", listOf(220.0, 329.63), 130, 0.14)
    fun playBell() = playChord("sfx_bell", listOf(523.25, 783.99, 1046.5), 260, 0.12)
    fun playHorn() = playChord("sfx_horn", listOf(293.66, 440.0, 587.33), 290, 0.14)
    fun playSword() = playTone("sfx_sword", 185.0, 110, 0.15)

    fun playEventStinger(illustration: String) {
        if (muted || backgroundPaused) return
        when (illustration) {
            "dragon_fire" -> playChord("evt_dragon_fire", listOf(110.0, 146.83, 164.81, 220.0), 520, 0.16)
            "winter_wall" -> playChord("evt_winter_wall", listOf(196.0, 293.66, 392.0), 560, 0.10)
            "dungeon_trial" -> playChord("evt_dungeon_trial", listOf(146.83, 174.61), 480, 0.15)
            "storm_fleet" -> playChord("evt_storm_fleet", listOf(98.0, 130.81, 146.83), 500, 0.16)
            "war_council" -> playChord("evt_war_council", listOf(164.81, 246.94, 329.63), 380, 0.14)
            "iron_throne" -> playChord("evt_iron_throne", listOf(146.83, 220.0, 329.63), 460, 0.14)
            "plague" -> playChord("evt_plague", listOf(130.81, 155.56, 196.0), 580, 0.13)
            "crusade" -> playChord("evt_crusade", listOf(220.0, 329.63, 440.0), 420, 0.15)
            "trade" -> playChord("evt_trade", listOf(659.25, 880.0, 1174.66), 240, 0.11)
            "tourney" -> playChord("evt_tourney", listOf(293.66, 369.99, 440.0, 587.33), 340, 0.13)
            "omen" -> playChord("evt_omen", listOf(329.63, 493.88, 659.25, 987.77), 580, 0.10)
            "coronation" -> playChord("evt_coronation", listOf(261.63, 329.63, 392.0, 523.25), 500, 0.14)
            "battle" -> playHorn()
            "intrigue" -> playChord("evt_intrigue", listOf(146.83, 174.61, 207.65), 420, 0.12)
            "feast" -> playChord("evt_feast", listOf(293.66, 369.99, 440.0), 300, 0.12)
            "hunt" -> playChord("evt_hunt", listOf(293.66, 440.0), 340, 0.13)
            "birth" -> playBell()
            else -> playChord("evt_throne", listOf(220.0, 293.66, 440.0), 360, 0.12)
        }
    }

    private fun playTone(cacheKey: String, freqHz: Double, durationMs: Int, gain: Double) {
        if (muted || backgroundPaused) return
        val buf = getOrSynthesizeBuffer(cacheKey, listOf(freqHz), durationMs, gain)
        scope.launch { playBufferAsync(buf, durationMs) }
    }

    private fun playChord(cacheKey: String, freqs: List<Double>, durationMs: Int, gain: Double) {
        if (muted || backgroundPaused) return
        val buf = getOrSynthesizeBuffer(cacheKey, freqs, durationMs, gain)
        scope.launch { playBufferAsync(buf, durationMs) }
    }

    private fun getOrSynthesizeBuffer(
        key: String,
        freqs: List<Double>,
        durationMs: Int,
        gain: Double
    ): ShortArray {
        bufferCache[key]?.let { return it }
        val count = (sampleRate * (durationMs / 1000.0)).toInt().coerceAtLeast(256)
        val buffer = ShortArray(count)
        val invCount = 1.0 / count
        val voiceCount = freqs.size.coerceAtLeast(1)

        for (i in 0 until count) {
            val t = i.toDouble() / sampleRate
            val env = exp(-4.5 * i * invCount) * (if (i < 96) i / 96.0 else 1.0)
            var sample = 0.0
            for (f in freqs) {
                sample += sin(2.0 * PI * f * t)
            }
            val normalized = (sample / voiceCount) * env * gain
            buffer[i] = (normalized.coerceIn(-1.0, 1.0) * Short.MAX_VALUE).toInt().toShort()
        }
        bufferCache.putIfAbsent(key, buffer)
        return buffer
    }

    private suspend fun playBufferAsync(buffer: ShortArray, durationMs: Int) {
        if (muted || backgroundPaused) return
        if (activeTracks.get() >= 3) return
        activeTracks.incrementAndGet()
        var track: AudioTrack? = null
        try {
            track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(buffer.size * 2)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .build()
            track.write(buffer, 0, buffer.size)
            track.play()
            delay(durationMs.toLong() + 25L)
        } catch (_: Exception) {
        } finally {
            try { track?.stop() } catch (_: Exception) {}
            try { track?.release() } catch (_: Exception) {}
            activeTracks.decrementAndGet()
        }
    }
}
