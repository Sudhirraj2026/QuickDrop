package com.quickdrop.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import io.socket.client.IO;
import io.socket.client.Socket;
import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

public class MainActivity extends Activity {

    private static final int FILE_PICKER = 1001;

    private EditText serverInput;
    private TextView statusText;
    private Socket socket;

    private String serverUrl = "http://10.12.101.71:3000";

    private final OkHttpClient httpClient =
            new OkHttpClient();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        buildUI();
        connectSocket();
    }

    private void buildUI() {

        LinearLayout root =
                new LinearLayout(this);

        root.setOrientation(
                LinearLayout.VERTICAL
        );

        root.setPadding(
                40,
                40,
                40,
                40
        );

        TextView title =
                new TextView(this);

        title.setText(
                "QuickDrop"
        );

        title.setTextSize(32);
        title.setGravity(Gravity.CENTER);

        root.addView(title);

        TextView subtitle =
                new TextView(this);

        subtitle.setText(
                "Mac ↔ Android File Transfer"
        );

        subtitle.setTextSize(18);
        subtitle.setGravity(Gravity.CENTER);

        root.addView(subtitle);

        serverInput =
                new EditText(this);

        serverInput.setHint(
                "Server IP"
        );

        serverInput.setText(
                "10.12.101.71"
        );

        root.addView(serverInput);

        Button connectButton =
                new Button(this);

        connectButton.setText(
                "Connect to Mac"
        );

        connectButton.setOnClickListener(
                v -> reconnect()
        );

        root.addView(connectButton);

        statusText =
                new TextView(this);

        statusText.setText(
                "⏳ Connecting..."
        );

        statusText.setTextSize(18);

        statusText.setPadding(
                0,
                30,
                0,
                30
        );

        root.addView(statusText);

        Button chooseFile =
                new Button(this);

        chooseFile.setText(
                "📤 Send File to Mac"
        );

        chooseFile.setOnClickListener(
                v -> chooseFile()
        );

        root.addView(chooseFile);

        TextView info =
                new TextView(this);

        info.setText(
                "\nMake sure Android and Mac are connected to the same Wi-Fi network.\n\n" +
                "Mac Server:\n" +
                "http://10.12.101.71:3000"
        );

        info.setTextSize(16);

        root.addView(info);

        setContentView(root);
    }

    private void reconnect() {

        serverUrl =
                "http://" +
                serverInput
                        .getText()
                        .toString()
                        .trim() +
                ":3000";

        disconnectSocket();
        connectSocket();
    }

    private void connectSocket() {

        try {

            statusText.setText(
                    "⏳ Connecting to " +
                    serverUrl
            );

            IO.Options options =
                    new IO.Options();

            options.transports =
                    new String[]{
                            "websocket",
                            "polling"
                    };

            options.auth =
                    new java.util.HashMap<>();

            options.auth.put(
                    "deviceType",
                    "android"
            );

            socket =
                    IO.socket(
                            serverUrl,
                            options
                    );

            socket.on(
                    Socket.EVENT_CONNECT,
                    args -> runOnUiThread(() ->
                            statusText.setText(
                                    "🟢 Android Connected\n" +
                                    socket.id()
                            )
                    )
            );

            socket.on(
                    Socket.EVENT_CONNECT_ERROR,
                    args -> runOnUiThread(() ->
                            statusText.setText(
                                    "❌ Connection Failed\n" +
                                    serverUrl
                            )
                    )
            );

            socket.on(
                    Socket.EVENT_DISCONNECT,
                    args -> runOnUiThread(() ->
                            statusText.setText(
                                    "🔴 Disconnected"
                            )
                    )
            );

            socket.connect();

        } catch (Exception error) {

            statusText.setText(
                    "❌ Socket Error: " +
                    error.getMessage()
            );
        }
    }

    private void disconnectSocket() {

        if (socket != null) {
            socket.disconnect();
            socket.off();
            socket = null;
        }
    }

    private void chooseFile() {

        Intent intent =
                new Intent(
                        Intent.ACTION_OPEN_DOCUMENT
                );

        intent.addCategory(
                Intent.CATEGORY_OPENABLE
        );

        intent.setType("*/*");

        startActivityForResult(
                intent,
                FILE_PICKER
        );
    }

    @Override
    protected void onActivityResult(
            int requestCode,
            int resultCode,
            Intent data
    ) {

        super.onActivityResult(
                requestCode,
                resultCode,
                data
        );

        if (
                requestCode == FILE_PICKER &&
                resultCode == RESULT_OK &&
                data != null
        ) {

            Uri uri =
                    data.getData();

            if (uri != null) {
                uploadFile(uri);
            }
        }
    }

    private void uploadFile(Uri uri) {

        new Thread(() -> {

            File tempFile = null;

            try {

                String fileName =
                        getFileName(uri);

                if (
                        fileName == null ||
                        fileName.trim().isEmpty()
                ) {
                    fileName =
                            "QuickDrop_File";
                }

                tempFile =
                        new File(
                                getCacheDir(),
                                fileName
                        );

                InputStream input =
                        getContentResolver()
                                .openInputStream(uri);

                FileOutputStream output =
                        new FileOutputStream(
                                tempFile
                        );

                byte[] buffer =
                        new byte[8192];

                int length;

                while (
                        (length =
                                input.read(buffer))
                                != -1
                ) {

                    output.write(
                            buffer,
                            0,
                            length
                    );
                }

                output.close();
                input.close();

                RequestBody fileBody =
                        RequestBody.create(
                                tempFile,
                                MediaType.parse(
                                        "application/octet-stream"
                                )
                        );

                MultipartBody requestBody =
                        new MultipartBody.Builder()
                                .setType(
                                        MultipartBody.FORM
                                )
                                .addFormDataPart(
                                        "file",
                                        fileName,
                                        fileBody
                                )
                                .build();

                Request request =
                        new Request.Builder()
                                .url(
                                        serverUrl +
                                        "/upload"
                                )
                                .post(
                                        requestBody
                                )
                                .build();

                Response response =
                        httpClient
                                .newCall(request)
                                .execute();

                String result =
                        response.body() != null
                                ? response.body().string()
                                : "";

                boolean success =
                        response.isSuccessful();

                runOnUiThread(() -> {

                    if (success) {

                        Toast.makeText(
                                this,
                                "✅ File sent to Mac",
                                Toast.LENGTH_LONG
                        ).show();

                        statusText.setText(
                                "🟢 File sent successfully"
                        );

                    } else {

                        Toast.makeText(
                                this,
                                "❌ Upload failed",
                                Toast.LENGTH_LONG
                        ).show();
                    }
                });

            } catch (Exception error) {

                runOnUiThread(() ->
                        Toast.makeText(
                                this,
                                "❌ " +
                                error.getMessage(),
                                Toast.LENGTH_LONG
                        ).show()
                );

            } finally {

                if (tempFile != null) {
                    tempFile.delete();
                }
            }

        }).start();
    }

    private String getFileName(Uri uri) {

        Cursor cursor =
                getContentResolver()
                        .query(
                                uri,
                                null,
                                null,
                                null,
                                null
                        );

        if (cursor != null) {

            int nameIndex =
                    cursor.getColumnIndex(
                            OpenableColumns.DISPLAY_NAME
                    );

            if (cursor.moveToFirst()) {

                String name =
                        cursor.getString(
                                nameIndex
                        );

                cursor.close();

                return name;
            }

            cursor.close();
        }

        return null;
    }

    @Override
    protected void onDestroy() {

        disconnectSocket();

        super.onDestroy();
    }
}
