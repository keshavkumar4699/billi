package app.billi.sound

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * billi's short sounds on Android. A music player registers itself with the phone, so after one purr the buttons on the
 * reader's headphones would have paused billi and not their music. A SoundPool plays along quietly and owns nothing.
 */
class SoundModule : Module() {
  private class Clip(val id: Int) {
    var ready = false
    var stream = 0
    /** Asked for before it was loaded: how loud, and whether it repeats. */
    var waiting: Pair<Float, Boolean>? = null
  }

  private val clips = HashMap<String, Clip>()
  private var pool: SoundPool? = null
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val audio get() = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  /** The phone's silent switch wins. */
  private val quiet = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.getIntExtra(AudioManager.EXTRA_RINGER_MODE, AudioManager.RINGER_MODE_NORMAL) != AudioManager.RINGER_MODE_NORMAL) stopAll()
    }
  }

  override fun definition() = ModuleDefinition {
    Name("BilliSound")

    /** `file` is the name the app's build gives a sound, such as assets_sounds_purr. */
    Function("play") { file: String, volume: Float, loop: Boolean ->
      synchronized(clips) { if (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL) start(file, volume, loop) }
    }
    Function("volume") { file: String, volume: Float ->
      synchronized(clips) {
        clips[file]?.let { c -> c.waiting = c.waiting?.copy(first = volume); if (c.stream != 0) pool?.setVolume(c.stream, volume, volume) }
      }
    }
    Function("stop") { file: String ->
      synchronized(clips) { clips[file]?.let(::stop) }
    }

    OnCreate { context.registerReceiver(quiet, IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION)) }
    OnActivityEntersBackground { pool?.autoPause() }
    OnActivityEntersForeground { pool?.autoResume() }
    OnDestroy {
      runCatching { context.unregisterReceiver(quiet) }
      synchronized(clips) { pool?.release(); pool = null; clips.clear() }
    }
  }

  private fun start(file: String, volume: Float, loop: Boolean) {
    val pool = pool ?: open().also { pool = it }
    val clip = clips[file] ?: run {
      val found = context.resources.getIdentifier(file, "raw", context.packageName)
      if (found == 0) return
      Clip(pool.load(context, found, 1)).also { clips[file] = it }
    }
    if (!clip.ready) { clip.waiting = volume to loop; return }
    stop(clip)
    clip.stream = pool.play(clip.id, volume, volume, 1, if (loop) -1 else 0, 1f)
  }

  private fun stop(clip: Clip) {
    clip.waiting = null
    if (clip.stream != 0) pool?.stop(clip.stream)
    clip.stream = 0
  }

  private fun stopAll() = synchronized(clips) { clips.values.forEach(::stop) }

  private fun open() = SoundPool.Builder()
    .setMaxStreams(6)
    .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
    .build()
    .apply {
      setOnLoadCompleteListener { pool, id, status ->
        synchronized(clips) {
          val clip = clips.values.find { it.id == id } ?: return@synchronized
          clip.ready = status == 0
          clip.waiting?.takeIf { clip.ready }?.let { (volume, loop) -> clip.stream = pool.play(id, volume, volume, 1, if (loop) -1 else 0, 1f) }
          clip.waiting = null
        }
      }
    }
}
