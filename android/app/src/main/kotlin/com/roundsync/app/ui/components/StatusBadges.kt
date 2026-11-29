package com.roundsync.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material.icons.outlined.Wifi
import androidx.compose.material.icons.outlined.WifiOff
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.roundsync.app.data.AiTelemetry
import com.roundsync.app.data.InferenceSourceLabel
import com.roundsync.app.data.Severity

@Composable
fun SeverityChip(severity: Severity) {
  val (bg, border, fg, icon) = when (severity) {
    Severity.ROUTINE -> Quad(
      Color(0xFFECFDF5),
      Color(0xFFA7F3D0),
      Color(0xFF065F46),
      Icons.Outlined.CheckCircle,
    )
    Severity.WATCH -> Quad(
      Color(0xFFFFFBEB),
      Color(0xFFFDE68A),
      Color(0xFF92400E),
      Icons.Outlined.Visibility,
    )
    Severity.URGENT -> Quad(
      Color(0xFFFFF7ED),
      Color(0xFFFDBA74),
      Color(0xFF9A3412),
      Icons.Outlined.WarningAmber,
    )
    Severity.CRITICAL -> Quad(
      Color(0xFFFFF1F2),
      Color(0xFFFDA4AF),
      Color(0xFF9F1239),
      Icons.Outlined.WarningAmber,
    )
  }

  StatusPill(
    text = severity.label.uppercase(),
    icon = icon,
    backgroundColor = bg,
    borderColor = border,
    contentColor = fg,
  )
}

@Composable
fun AiSourceChip(telemetry: AiTelemetry) {
  val isOnDevice = telemetry.inferenceSource == InferenceSourceLabel.ON_DEVICE
  StatusPill(
    text = if (isOnDevice) {
      "On-Device · Nano (${telemetry.latencyMs}ms)"
    } else {
      "Cloud · ${telemetry.modelLabel} (${telemetry.latencyMs}ms)"
    },
    icon = if (isOnDevice) Icons.Outlined.Memory else Icons.Outlined.Cloud,
    backgroundColor = if (isOnDevice) Color(0xFFF0FDFA) else Color(0xFFEEF2FF),
    borderColor = if (isOnDevice) Color(0xFF99F6E4) else Color(0xFFC7D2FE),
    contentColor = if (isOnDevice) Color(0xFF134E4A) else Color(0xFF312E81),
  )
}

@Composable
fun SyncChip(hasPendingWrites: Boolean, capturedOffline: Boolean) {
  StatusPill(
    text = when {
      hasPendingWrites -> "Queued Offline"
      capturedOffline -> "Offline · Synced"
      else -> "Synced"
    },
    icon = if (hasPendingWrites) Icons.Outlined.Schedule else Icons.Outlined.CheckCircle,
    backgroundColor = if (hasPendingWrites) Color(0xFFFFFBEB) else Color(0xFFF1F5F9),
    borderColor = if (hasPendingWrites) Color(0xFFFCD34D) else Color(0xFFCBD5E1),
    contentColor = if (hasPendingWrites) Color(0xFF92400E) else Color(0xFF334155),
  )
}

@Composable
fun ConnectivityChip(isOnline: Boolean) {
  StatusPill(
    text = if (isOnline) "Online" else "Offline Cache",
    icon = if (isOnline) Icons.Outlined.Wifi else Icons.Outlined.WifiOff,
    backgroundColor = if (isOnline) Color(0xFFECFDF5) else Color(0xFFFFFBEB),
    borderColor = if (isOnline) Color(0xFFA7F3D0) else Color(0xFFFCD34D),
    contentColor = if (isOnline) Color(0xFF065F46) else Color(0xFF92400E),
  )
}

@Composable
fun StatusPill(
  text: String,
  icon: ImageVector,
  backgroundColor: Color,
  borderColor: Color,
  contentColor: Color,
) {
  Surface(
    color = backgroundColor,
    shape = RoundedCornerShape(999.dp),
    border = BorderStroke(1.dp, borderColor),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = contentColor,
        modifier = Modifier.size(13.dp),
      )
      Text(
        text = text,
        color = contentColor,
        fontSize = 11.sp,
        fontWeight = FontWeight.SemiBold,
      )
    }
  }
}

private data class Quad(
  val bg: Color,
  val border: Color,
  val fg: Color,
  val icon: ImageVector,
)
