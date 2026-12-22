<?php
/**
 * Plugin Name: linnk.pro Migrator (Elementor -> linnk.pro)
 * Description: Migra páginas de perfiles creadas en WordPress / Elementor / UAE (con fotos embebidas, bios, redes sociales y enlaces) hacia la nueva plataforma linnk.pro.
 * Version: 1.1.1
 * Author: linnk.pro
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * Text Domain: linnk-pro-migrator
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'LINNK_MIGRATOR_VERSION', '1.1.1' );
define( 'LINNK_MIGRATOR_DIR', plugin_dir_path( __FILE__ ) );
define( 'LINNK_MIGRATOR_URL', plugin_dir_url( __FILE__ ) );

require_once LINNK_MIGRATOR_DIR . 'includes/class-extractor.php';

class Linnk_Pro_Migrator_Plugin {

	const OPTION_KEY = 'linnk_pro_migrator_settings';

	public function __construct() {
		add_action( 'admin_menu', array( $this, 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );

		add_action( 'wp_ajax_linnk_migrator_scan', array( $this, 'ajax_scan_pages' ) );
		add_action( 'wp_ajax_linnk_migrator_test', array( $this, 'ajax_test_connection' ) );
		add_action( 'wp_ajax_linnk_migrator_batch', array( $this, 'ajax_migrate_batch' ) );
		add_action( 'wp_ajax_linnk_migrator_preview', array( $this, 'ajax_preview_page' ) );
		add_action( 'wp_ajax_linnk_migrator_export_json', array( $this, 'ajax_export_json' ) );
	}

	public function register_menu() {
		add_management_page(
			'Migrar a linnk.pro',
			'Migrar a linnk.pro',
			'manage_options',
			'linnk-pro-migrator',
			array( $this, 'render_admin_page' )
		);
	}

	public function enqueue_assets( $hook ) {
		if ( 'tools_page_linnk-pro-migrator' !== $hook ) {
			return;
		}

		wp_enqueue_style(
			'linnk-migrator-admin',
			LINNK_MIGRATOR_URL . 'assets/admin.css',
			array(),
			LINNK_MIGRATOR_VERSION
		);

		wp_enqueue_script(
			'linnk-migrator-admin',
			LINNK_MIGRATOR_URL . 'assets/admin.js',
			array(),
			LINNK_MIGRATOR_VERSION,
			true
		);

		wp_localize_script(
			'linnk-migrator-admin',
			'LinnkMigratorConfig',
			array(
				'ajaxUrl' => admin_url( 'admin-ajax.php' ),
				'nonce'   => wp_create_nonce( 'linnk_pro_migrator_nonce' ),
			)
		);
	}

	private function get_saved_settings() {
		$defaults = array(
			'target_url'      => 'https://savvy-darkorchid-hamster-65.hostingersite.com',
			'default_theme'   => 'minimal',
			'button_style'    => 'rounded',
			'import_mode'     => 'skip',
			'batch_size'      => 2,
			'embed_images'    => 1,
			'feature_first'   => 1,
			'auto_theme_dark' => 1,
		);
		$saved = get_option( self::OPTION_KEY, array() );
		return wp_parse_args( is_array( $saved ) ? $saved : array(), $defaults );
	}

	private function save_settings_from_request() {
		$settings = array(
			'target_url'      => isset( $_POST['target_url'] ) ? esc_url_raw( untrailingslashit( trim( wp_unslash( $_POST['target_url'] ) ) ) ) : '',
			'default_theme'   => isset( $_POST['default_theme'] ) ? sanitize_key( wp_unslash( $_POST['default_theme'] ) ) : 'minimal',
			'button_style'    => isset( $_POST['button_style'] ) ? sanitize_key( wp_unslash( $_POST['button_style'] ) ) : 'rounded',
			'import_mode'     => ( isset( $_POST['import_mode'] ) && 'upsert' === $_POST['import_mode'] ) ? 'upsert' : 'skip',
			'batch_size'      => isset( $_POST['batch_size'] ) ? max( 1, min( 15, intval( $_POST['batch_size'] ) ) ) : 5,
			'embed_images'    => ! empty( $_POST['embed_images'] ) ? 1 : 0,
			'feature_first'   => ! empty( $_POST['feature_first'] ) ? 1 : 0,
			'auto_theme_dark' => ! empty( $_POST['auto_theme_dark'] ) ? 1 : 0,
		);
		update_option( self::OPTION_KEY, $settings, false );
		return $settings;
	}

	private function verify_ajax() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => 'No tienes permisos de administrador.' ), 403 );
		}
		check_ajax_referer( 'linnk_pro_migrator_nonce', 'nonce' );
	}

	public function render_admin_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$settings = $this->get_saved_settings();
		?>
		<div class="wrap linnk-migrator-wrap">
			<div class="linnk-header">
				<div>
					<h1>Migrador WordPress / Elementor &rarr; linnk.pro</h1>
					<p class="linnk-subtitle">
						Extrae automáticamente foto de perfil, imagen de fondo, imagen QR (embebidas en Base64 para no depender de WordPress), nombres, biografías, redes sociales y botones de Elementor / UAE.
					</p>
				</div>
				<span class="linnk-badge">v<?php echo esc_html( LINNK_MIGRATOR_VERSION ); ?></span>
			</div>

			<div class="linnk-grid">
				<!-- Paso 1: Conexión -->
				<div class="linnk-card">
					<h2>1. Conexión con tu nuevo linnk.pro</h2>

					<div class="linnk-field">
						<label for="lm-target-url">URL de tu app linnk.pro (Hostinger)</label>
						<input
							type="url"
							id="lm-target-url"
							value="<?php echo esc_attr( $settings['target_url'] ); ?>"
							placeholder="https://tu-sitio.hostingersite.com"
						/>
						<p class="description">Sin barra al final. El plugin enviará los lotes a <code>/api/admin/import</code>.</p>
					</div>

					<div class="linnk-field">
						<label for="lm-secret">Clave secreta de migración (<code>MIGRATION_SECRET</code>)</label>
						<input
							type="password"
							id="lm-secret"
							value=""
							placeholder="La misma clave que configures en Hostinger"
							autocomplete="off"
						/>
						<p class="description">Agrégala en Hostinger &rarr; Variables de entorno como <code>MIGRATION_SECRET</code>. No se guarda en disco.</p>
					</div>

					<div class="linnk-field">
						<label for="lm-default-pass">Contraseña temporal para usuarios migrados (opcional)</label>
						<input
							type="text"
							id="lm-default-pass"
							value=""
							placeholder="Déjalo vacío para generar una única y segura por usuario"
							autocomplete="off"
						/>
						<p class="description">Al terminar podrás descargar un archivo <strong>CSV</strong> con el correo y contraseña temporal de cada usuario creado.</p>
					</div>

					<div class="linnk-actions-row">
						<button type="button" id="lm-btn-test" class="button button-secondary">
							Probar conexión
						</button>
						<span id="lm-test-status" class="linnk-status-text"></span>
					</div>
				</div>

				<!-- Paso 2: Opciones de migración -->
				<div class="linnk-card">
					<h2>2. Opciones de migración</h2>

					<div class="linnk-two-col">
						<div class="linnk-field">
							<label for="lm-theme">Tema por defecto</label>
							<select id="lm-theme">
								<?php
								$themes = array(
									'minimal'  => 'Minimalista (claro)',
									'obsidian' => 'Obsidiana (oscuro)',
									'aurora'   => 'Aurora (violeta)',
									'sunset'   => 'Atardecer',
									'forest'   => 'Esmeralda',
									'midnight' => 'Neón (azul oscuro)',
									'paper'    => 'Editorial',
									'ocean'    => 'Océano',
								);
								foreach ( $themes as $id => $label ) {
									printf(
										'<option value="%s" %s>%s</option>',
										esc_attr( $id ),
										selected( $settings['default_theme'], $id, false ),
										esc_html( $label )
									);
								}
								?>
							</select>
						</div>

						<div class="linnk-field">
							<label for="lm-btn-style">Estilo de botones</label>
							<select id="lm-btn-style">
								<?php
								$styles = array(
									'rounded' => 'Redondeado',
									'pill'    => 'Píldora',
									'sharp'   => 'Recto',
									'outline' => 'Contorno',
									'shadow'  => 'Relieve',
								);
								foreach ( $styles as $id => $label ) {
									printf(
										'<option value="%s" %s>%s</option>',
										esc_attr( $id ),
										selected( $settings['button_style'], $id, false ),
										esc_html( $label )
									);
								}
								?>
							</select>
						</div>
					</div>

					<div class="linnk-two-col">
						<div class="linnk-field">
							<label for="lm-mode">Si el usuario ya existe en linnk.pro</label>
							<select id="lm-mode">
								<option value="skip" <?php selected( $settings['import_mode'], 'skip' ); ?>>Omitir (no sobrescribir)</option>
								<option value="upsert" <?php selected( $settings['import_mode'], 'upsert' ); ?>>Actualizar perfil y enlaces</option>
							</select>
						</div>

						<div class="linnk-field">
							<label for="lm-batch-size">Perfiles por lote</label>
							<select id="lm-batch-size">
								<?php foreach ( array( 1, 2, 3, 5 ) as $n ) : ?>
									<option value="<?php echo esc_attr( $n ); ?>" <?php selected( (int) $settings['batch_size'], $n ); ?>>
										<?php echo esc_html( $n ); ?> páginas por solicitud
									</option>
								<?php endforeach; ?>
							</select>
						</div>
					</div>

					<div class="linnk-checks">
						<label>
							<input type="checkbox" id="lm-embed-images" <?php checked( $settings['embed_images'], 1 ); ?> />
							<span><strong>Embeber foto de perfil, fondo y QR en Base64</strong> — recomendado para que todas las imágenes sigan funcionando cuando apagues WordPress.</span>
						</label>
						<label>
							<input type="checkbox" id="lm-auto-dark" <?php checked( $settings['auto_theme_dark'], 1 ); ?> />
							<span>Detectar fondo oscuro en Elementor y asignar tema <em>Obsidiana</em> automáticamente.</span>
						</label>
						<label>
							<input type="checkbox" id="lm-feature-first" <?php checked( $settings['feature_first'], 1 ); ?> />
							<span>Destacar el primer enlace de cada perfil.</span>
						</label>
					</div>
				</div>
			</div>

			<!-- Paso 3: Selección de páginas -->
			<div class="linnk-card linnk-full">
				<div class="linnk-card-head">
					<div>
						<h2>3. Páginas detectadas en WordPress</h2>
						<p class="description">Escanea tus páginas publicadas, revisa qué se extraerá de cada una y selecciona las que quieres migrar.</p>
					</div>
					<div class="linnk-actions-row">
						<button type="button" id="lm-btn-scan" class="button button-primary">
							Escanear páginas
						</button>
						<button type="button" id="lm-btn-export-json" class="button button-secondary" disabled>
							Descargar respaldo JSON
						</button>
					</div>
				</div>

				<div id="lm-scan-summary" class="linnk-summary" style="display:none;"></div>

				<div id="lm-table-controls" class="linnk-table-controls" style="display:none;">
					<input type="search" id="lm-search" placeholder="Filtrar por nombre o slug..." />
					<div class="linnk-actions-row">
						<button type="button" id="lm-select-all" class="button button-small">Seleccionar visibles</button>
						<button type="button" id="lm-deselect-all" class="button button-small">Deseleccionar visibles</button>
						<button type="button" id="lm-btn-migrate" class="button button-primary button-hero">
							Migrar seleccionados (<span id="lm-selected-count">0</span>)
						</button>
					</div>
				</div>

				<!-- Barra de progreso -->
				<div id="lm-progress-box" class="linnk-progress-box" style="display:none;">
					<div class="linnk-progress-head">
						<strong id="lm-progress-label">Preparando migración...</strong>
						<span id="lm-progress-pct">0%</span>
					</div>
					<div class="linnk-progress-bar">
						<div id="lm-progress-fill" class="linnk-progress-fill" style="width:0%;"></div>
					</div>
					<div class="linnk-progress-stats" id="lm-progress-stats"></div>
					<div class="linnk-actions-row" style="margin-top:12px;">
						<button type="button" id="lm-btn-stop" class="button button-secondary" style="display:none;">
							Detener después de este lote
						</button>
						<button type="button" id="lm-btn-download-csv" class="button button-primary" style="display:none;">
							Descargar reporte CSV con accesos
						</button>
					</div>
				</div>

				<div id="lm-table-wrap" class="linnk-table-wrap" style="display:none;">
					<table class="wp-list-table widefat fixed striped">
						<thead>
							<tr>
								<th class="check-column"><input type="checkbox" id="lm-check-all-top" /></th>
								<th style="width:54px;">Foto</th>
								<th style="width:56px;">Fondo</th>
								<th style="width:52px;">QR</th>
								<th>Slug (URL destino)</th>
								<th>Nombre detectado</th>
								<th style="width:80px;">Enlaces</th>
								<th style="width:70px;">Redes</th>
								<th style="width:105px;">Estado</th>
								<th style="width:95px;">Acción</th>
							</tr>
						</thead>
						<tbody id="lm-pages-tbody"></tbody>
					</table>
				</div>
			</div>

			<!-- Modal de vista previa -->
			<div id="lm-modal" class="linnk-modal" style="display:none;">
				<div class="linnk-modal-content">
					<div class="linnk-modal-head">
						<h3 id="lm-modal-title">Vista previa de extracción</h3>
						<button type="button" id="lm-modal-close" class="button button-small">&times;</button>
					</div>
					<div id="lm-modal-body" class="linnk-modal-body"></div>
				</div>
			</div>
		</div>
		<?php
	}

	public function ajax_scan_pages() {
		$this->verify_ajax();

		$pages = get_posts(
			array(
				'post_type'      => 'page',
				'post_status'    => 'publish',
				'posts_per_page' => -1,
				'orderby'        => 'title',
				'order'          => 'ASC',
			)
		);

		$items = array();
		foreach ( $pages as $post ) {
			$summary = Linnk_Pro_Extractor::scan_summary( $post );
			$items[] = $summary;
		}

		wp_send_json_success(
			array(
				'total' => count( $items ),
				'pages' => $items,
			)
		);
	}

	public function ajax_preview_page() {
		$this->verify_ajax();

		$post_id = isset( $_POST['post_id'] ) ? intval( $_POST['post_id'] ) : 0;
		$post    = get_post( $post_id );
		if ( ! $post || 'page' !== $post->post_type ) {
			wp_send_json_error( array( 'message' => 'Página no encontrada.' ), 404 );
		}

		$options = array(
			'default_theme'   => isset( $_POST['default_theme'] ) ? sanitize_key( wp_unslash( $_POST['default_theme'] ) ) : 'minimal',
			'button_style'    => isset( $_POST['button_style'] ) ? sanitize_key( wp_unslash( $_POST['button_style'] ) ) : 'rounded',
			'embed_images'    => ! empty( $_POST['embed_images'] ),
			'feature_first'   => ! empty( $_POST['feature_first'] ),
			'auto_theme_dark' => ! empty( $_POST['auto_theme_dark'] ),
		);

		$extracted = Linnk_Pro_Extractor::extract_page( $post, $options );
		wp_send_json_success( array( 'profile' => $extracted ) );
	}

	public function ajax_test_connection() {
		$this->verify_ajax();
		$settings = $this->save_settings_from_request();

		$target_url = $settings['target_url'];
		$secret     = isset( $_POST['secret'] ) ? trim( wp_unslash( $_POST['secret'] ) ) : '';

		if ( empty( $target_url ) ) {
			wp_send_json_error( array( 'message' => 'Ingresa la URL destino de linnk.pro.' ) );
		}
		if ( empty( $secret ) ) {
			wp_send_json_error( array( 'message' => 'Ingresa la clave MIGRATION_SECRET.' ) );
		}

		$endpoint = untrailingslashit( $target_url ) . '/api/admin/import';
		$response = wp_remote_get(
			$endpoint,
			array(
				'timeout' => 20,
				'headers' => array(
					'Authorization' => 'Bearer ' . $secret,
					'Accept'        => 'application/json',
				),
			)
		);

		if ( is_wp_error( $response ) ) {
			wp_send_json_error( array( 'message' => 'No se pudo conectar: ' . $response->get_error_message() ) );
		}

		$code = wp_remote_retrieve_response_code( $response );
		$body = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( 200 !== $code || empty( $body['ok'] ) ) {
			$err = is_array( $body ) && ! empty( $body['error'] )
				? $body['error']
				: 'Respuesta HTTP ' . $code . ' desde ' . $endpoint;
			wp_send_json_error( array( 'message' => $err ) );
		}

		$storage = isset( $body['storage'] ) ? strtoupper( $body['storage'] ) : 'OK';
		if ( empty( $body['supportsBackgroundAndQr'] ) ) {
			wp_send_json_error(
				array(
					'message' => 'Conectado a ' . $storage . ', PERO Hostinger aún tiene desplegada una versión antigua de linnk.pro (sin soporte de Fondo y QR). Haz clic en Implementar / Redeploy en Hostinger y vuelve a probar.',
				)
			);
		}
		wp_send_json_success(
			array(
				'message' => 'Conexión exitosa (Base de datos: ' . $storage . ' · Fondo y QR activos).',
				'storage' => $storage,
			)
		);
	}

	public function ajax_migrate_batch() {
		$this->verify_ajax();
		$settings = $this->save_settings_from_request();

		$target_url       = $settings['target_url'];
		$secret           = isset( $_POST['secret'] ) ? trim( wp_unslash( $_POST['secret'] ) ) : '';
		$default_password = isset( $_POST['default_password'] ) ? trim( wp_unslash( $_POST['default_password'] ) ) : '';
		$raw_ids          = isset( $_POST['post_ids'] ) ? wp_unslash( $_POST['post_ids'] ) : array();

		if ( is_string( $raw_ids ) ) {
			$raw_ids = json_decode( $raw_ids, true );
		}

		if ( empty( $target_url ) || empty( $secret ) ) {
			wp_send_json_error( array( 'message' => 'Falta la URL destino o la clave MIGRATION_SECRET.' ) );
		}

		if ( ! is_array( $raw_ids ) || empty( $raw_ids ) ) {
			wp_send_json_error( array( 'message' => 'No se recibieron páginas para este lote.' ) );
		}

		$options = array(
			'default_theme'   => $settings['default_theme'],
			'button_style'    => $settings['button_style'],
			'embed_images'    => ! empty( $settings['embed_images'] ),
			'feature_first'   => ! empty( $settings['feature_first'] ),
			'auto_theme_dark' => ! empty( $settings['auto_theme_dark'] ),
		);

		$profiles = array();
		$id_by_slug = array();

		foreach ( $raw_ids as $pid ) {
			$post = get_post( intval( $pid ) );
			if ( ! $post || 'page' !== $post->post_type ) {
				continue;
			}
			$profile = Linnk_Pro_Extractor::extract_page( $post, $options );
			$profiles[] = $profile;
			$id_by_slug[ $profile['username'] ] = $post->ID;
		}

		if ( empty( $profiles ) ) {
			wp_send_json_error( array( 'message' => 'Ninguna página válida en este lote.' ) );
		}

		$payload = array(
			'mode'     => $settings['import_mode'],
			'profiles' => $profiles,
		);
		if ( strlen( $default_password ) >= 6 ) {
			$payload['defaultPassword'] = $default_password;
		}

		$endpoint = untrailingslashit( $target_url ) . '/api/admin/import';
		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout' => 50,
				'headers' => array(
					'Authorization' => 'Bearer ' . $secret,
					'Content-Type'  => 'application/json',
					'Accept'        => 'application/json',
				),
				'body'    => wp_json_encode( $payload ),
			)
		);

		if ( is_wp_error( $response ) ) {
			wp_send_json_error( array( 'message' => 'Error de red enviando lote: ' . $response->get_error_message() ) );
		}

		$code = wp_remote_retrieve_response_code( $response );
		$body = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( $code < 200 || $code >= 300 || empty( $body['ok'] ) ) {
			$err = is_array( $body ) && ! empty( $body['error'] )
				? $body['error']
				: 'Error HTTP ' . $code . ' al importar lote.';
			wp_send_json_error( array( 'message' => $err ) );
		}

		if ( ! empty( $body['results'] ) && is_array( $body['results'] ) ) {
			foreach ( $body['results'] as &$res ) {
				$slug = isset( $res['username'] ) ? $res['username'] : '';
				if ( isset( $id_by_slug[ $slug ] ) ) {
					$res['postId'] = $id_by_slug[ $slug ];
				}
			}
			unset( $res );
		}

		wp_send_json_success( $body );
	}

	public function ajax_export_json() {
		$this->verify_ajax();

		$raw_ids = isset( $_POST['post_ids'] ) ? wp_unslash( $_POST['post_ids'] ) : array();
		if ( is_string( $raw_ids ) ) {
			$raw_ids = json_decode( $raw_ids, true );
		}
		if ( ! is_array( $raw_ids ) || empty( $raw_ids ) ) {
			wp_send_json_error( array( 'message' => 'Selecciona al menos una página para exportar.' ) );
		}

		$options = array(
			'default_theme'   => isset( $_POST['default_theme'] ) ? sanitize_key( wp_unslash( $_POST['default_theme'] ) ) : 'minimal',
			'button_style'    => isset( $_POST['button_style'] ) ? sanitize_key( wp_unslash( $_POST['button_style'] ) ) : 'rounded',
			'embed_images'    => ! empty( $_POST['embed_images'] ),
			'feature_first'   => ! empty( $_POST['feature_first'] ),
			'auto_theme_dark' => ! empty( $_POST['auto_theme_dark'] ),
		);

		$profiles = array();
		foreach ( $raw_ids as $pid ) {
			$post = get_post( intval( $pid ) );
			if ( ! $post || 'page' !== $post->post_type ) {
				continue;
			}
			$profiles[] = Linnk_Pro_Extractor::extract_page( $post, $options );
		}

		wp_send_json_success(
			array(
				'exportedAt' => gmdate( 'c' ),
				'count'      => count( $profiles ),
				'profiles'   => $profiles,
			)
		);
	}
}

new Linnk_Pro_Migrator_Plugin();
